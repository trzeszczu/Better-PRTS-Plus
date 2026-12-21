    let activeAccountId = 1;
    let nextAccountId = 4;
    let accountsData = createEmptyAccountsData();
    let accountsTraining = { 1: {}, 2: {}, 3: {} };
    let accountMeta = createDefaultAccountMeta();
    let ownedOpsSet = new Set();

    function getCurrentAccountState() {
        return createAccountState({ activeAccountId, nextAccountId, accountsData, accountsTraining, accountMeta });
    }

    function publishAccountState(value) {
        const state = createAccountState(value);
        activeAccountId = state.activeAccountId;
        nextAccountId = state.nextAccountId;
        accountsData = state.accountsData;
        accountsTraining = state.accountsTraining;
        accountMeta = state.accountMeta;
        ownedOpsSet = new Set(accountsData[activeAccountId] || []);
        return state;
    }

    function commitAccountState(value) {
        const state = createAccountState(value);
        GM_setValue(ACCOUNTS_DATA_KEY, serializeAccountState(state));
        return publishAccountState(state);
    }

    function readAccountStorageSnapshot() {
        const legacyAccounts = {};
        LEGACY_ACCOUNT_IDS.forEach(id => {
            legacyAccounts[id] = GM_getValue(`prts_plus_user_ops_${id}`);
        });
        return {
            unifiedStore: GM_getValue(ACCOUNTS_DATA_KEY),
            legacyAccounts,
            legacyActiveAccountId: GM_getValue('prts_plus_active_account'),
            veryOldStore: GM_getValue('prts_plus_user_ops'),
            legacySklandSummary: GM_getValue(SKLAND_LAST_IMPORT_KEY)
        };
    }

    function reportAccountStateDiagnostics(diagnostics) {
        diagnostics.forEach(diagnostic => {
            console.warn('[Better PRTS] 账号数据兼容诊断', diagnostic.code, diagnostic.source);
        });
    }

    /**
     * 加载干员数据，迁移旧版存储格式。
     */
    function loadOwnedOps() {
        const resolved = resolveStoredAccountState(readAccountStorageSnapshot());
        reportAccountStateDiagnostics(resolved.diagnostics);
        if (resolved.migrated) {
            commitAccountState(resolved.state);
        } else {
            publishAccountState(resolved.state);
        }
        console.log(`[Better PRTS] 已加载账号 ${activeAccountId} 的 ${ownedOpsSet.size} 名干员`);
    }

    /**
     * 执行账号切换
     */
    function switchAccount(id) {
        const restoreFocus = document.activeElement?.id === 'btn-account';
        try {
            const latest = resolveStoredAccountState(readAccountStorageSnapshot()).state;
            commitAccountState(createAccountSwitchState(latest, id));
            refreshAccountStateUi();
            if (restoreFocus) document.getElementById('btn-account')?.focus({ preventScroll: true });
        } catch (error) {
            showPrtsToast(t('account.switchFailed'), 'error', error.message);
        }
    }

    // 给主控制栏用的循环切换
    function cycleAccount() {
        const ids = getAccountIds();
        switchAccount(ids[(ids.indexOf(activeAccountId) + 1) % ids.length]);
    }

    function refreshAccountControls() {
        const canRemove = getAccountIds().length > 1;
        document.querySelectorAll('.prts-account-list').forEach(renderAccountList);
        document.querySelectorAll('.prts-account-select').forEach(select => {
            const previousId = Number(select.value);
            createAccountSelect(select.id, select.id === 'btn-account' ? activeAccountId : previousId, select.onchange);
            if (select.id !== 'btn-account' && Number(select.value) !== previousId && !select.disabled) select.onchange?.();
        });
        document.querySelectorAll('.prts-acc-btn').forEach(btn => {
            const id = normalizeAccountId(btn.dataset.id);
            const label = getAccountLabel(id);
            btn.querySelector('.prts-account-name').textContent = label;
            btn.querySelector('.prts-account-count').textContent = t('account.countText', { count: getAccountOperatorCount(id) });
            btn.title = formatAccountSklandTitle(id);
            btn.setAttribute('aria-label', t('account.ariaSwitchTo', { label }));
            btn.setAttribute('aria-pressed', String(id === activeAccountId));
            btn.classList.toggle('active', id === activeAccountId);
            const row = btn.closest('.prts-account-row');
            row.classList.toggle('is-active', id === activeAccountId);
            row.querySelector('.prts-account-rename').setAttribute('aria-label', t('account.ariaRename', { label }));
            const removeButton = row.querySelector('.prts-account-delete');
            removeButton.setAttribute('aria-label', t('account.ariaDelete', { label }));
            removeButton.disabled = !canRemove;
            removeButton.title = canRemove ? t('account.ariaDelete', { label }) : t('account.minOneAccountTitle');

            const syncMetaEl = btn.querySelector('.prts-account-sync-meta');
            if (syncMetaEl) {
                const meta = isEnglishLocale() ? null : getAccountSklandSyncMeta(id);
                syncMetaEl.textContent = meta ? `森空岛 · ${new Date(meta.importedAt).toLocaleString(undefined, {
                    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
                })}` : '';
                syncMetaEl.classList.toggle('is-visible', Boolean(meta));
            }
        });

        document.querySelectorAll('[data-prts-config-key]').forEach(input => {
            const key = input.dataset.prtsConfigKey;
            if (key && Object.prototype.hasOwnProperty.call(CONFIG, key)) {
                if (input.tagName === 'BUTTON') input.setAttribute('aria-pressed', String(input.value === CONFIG[key]));
                else input.checked = CONFIG[key] === true;
            }
        });
        updateSettingsReloadNotice();
    }

    function refreshAccountStateUi(forceFilterUpdate = false) {
        injectFilterControls();
        refreshAccountControls();
        updateFloatingLayout();
        applySidebarCollapse();
        if (forceFilterUpdate || CONFIG.filterMode !== 'NONE' || CONFIG.trainingCheck) requestFilterUpdate();
    }

    async function confirmOperatorImport(accountId, names, training, sourceLabel) {
        const id = normalizeAccountId(accountId);
        const displayOp = op => (typeof getOperatorDisplayName === 'function' ? getOperatorDisplayName(op) : op);
        while (true) {
            const resolved = resolveStoredAccountState(readAccountStorageSnapshot());
            reportAccountStateDiagnostics(resolved.diagnostics);
            const state = resolved.state;
            requireAccount(state, id);
            const diff = getOperatorImportDiff(state.accountsData[id], names, state.accountsTraining[id], training);
            const danger = diff.removed > 0 || diff.decreasedTrainingNames.length > 0 || diff.clearedTrainingNames.length > 0;
            const targetLabel = state.accountMeta[id].labelSource === 'default'
                ? t('account.defaultLabel', { id })
                : state.accountMeta[id].label;
            const lines = [
                t('import.confirmTarget', { label: targetLabel, id }),
                t('import.sourcePrefix', { source: sourceLabel || t('import.sourceDefault') }),
                t('import.confirmCountChange', { before: state.accountsData[id].length, after: diff.total }),
                t('import.confirmDiff', { added: diff.added, removed: diff.removed }),
                diff.trainingCount
                    ? t('import.confirmTrainingCount', { count: diff.trainingCount, total: diff.total })
                    : t('import.confirmNoTraining'),
                t('import.confirmReplaceNote')
            ];
            if (diff.removed) {
                lines.push(t('import.confirmRemoved', {
                    count: diff.removed,
                    list: formatListJoin(diff.removedNames.map(displayOp))
                }));
            }
            if (diff.decreasedTrainingNames.length) {
                lines.push(t('import.confirmDecreased', {
                    count: diff.decreasedTrainingNames.length,
                    list: formatListJoin(diff.decreasedTrainingNames.map(displayOp))
                }));
            }
            if (diff.clearedTrainingNames.length) {
                lines.push(t('import.confirmCleared', {
                    count: diff.clearedTrainingNames.length,
                    list: formatListJoin(diff.clearedTrainingNames.map(displayOp))
                }));
            }
            if (danger) lines.push(t('import.confirmDangerNote'));
            const confirmed = await showPrtsConfirm({
                title: danger ? t('import.confirmDangerTitle') : t('import.confirmPreviewTitle'),
                message: lines.join('\n'),
                confirmText: danger ? t('import.confirmDangerBtn') : t('import.confirmBtn'),
                cancelText: t('common.cancel'),
                tone: danger ? 'danger' : ''
            });
            if (!confirmed) return null;

            const latest = resolveStoredAccountState(readAccountStorageSnapshot()).state;
            if (['accountsData', 'accountsTraining', 'accountMeta'].some(key =>
                JSON.stringify(state[key][id]) !== JSON.stringify(latest[key][id]))) continue;
            return latest;
        }
    }

    async function renameAccount(id) {
        const accountId = normalizeAccountId(id);
        const currentLabel = getAccountLabel(accountId);
        const rawLabel = await showPrtsPrompt({
            title: t('account.renameTitle', { id: accountId }),
            message: t('account.renameMessage'),
            inputLabel: t('account.nicknameLabel'),
            defaultValue: currentLabel,
            maxLength: ACCOUNT_LABEL_MAX_LENGTH,
            confirmText: t('common.save'),
            cancelText: t('common.cancel')
        });
        if (rawLabel === null) return;

        try {
            const latest = resolveStoredAccountState(readAccountStorageSnapshot()).state;
            commitAccountState(createRenamedAccountState(latest, accountId, rawLabel));
            refreshAccountStateUi();
            showPrtsToast(t('account.renamedToast'), 'success', t('account.renamedDetail', {
                label: getAccountLabel(accountId),
                count: getAccountOperatorCount(accountId)
            }));
        } catch (error) {
            showPrtsToast(t('account.renameFailed'), 'error', error.message);
        }
    }

    async function addAccount() {
        const label = await showPrtsPrompt({
            title: t('account.addTitle'), message: t('account.addMessage'), inputLabel: t('account.nicknameLabel'),
            maxLength: ACCOUNT_LABEL_MAX_LENGTH, confirmText: t('common.add'), cancelText: t('common.cancel')
        });
        if (label === null) return;
        try {
            const latest = resolveStoredAccountState(readAccountStorageSnapshot()).state;
            commitAccountState(createAddedAccountState(latest, label));
            refreshAccountStateUi();
            showPrtsToast(t('account.addedToast'), 'success', t('account.addedDetail', { label: getAccountLabel(activeAccountId) }));
        } catch (error) {
            showPrtsToast(t('account.addFailed'), 'error', error.message);
        }
    }

    async function removeAccount(accountId) {
        try {
            while (true) {
                const state = resolveStoredAccountState(readAccountStorageSnapshot()).state;
                const id = requireAccount(state, accountId);
                if (getAccountIds(state.accountsData).length <= 1) throw new Error(t('account.errMinOne'));
                const targetLabel = state.accountMeta[id].labelSource === 'default'
                    ? t('account.defaultLabel', { id })
                    : state.accountMeta[id].label;
                const confirmed = await showPrtsConfirm({
                    title: t('account.deleteTitle'),
                    message: t('account.deleteMessage', { label: targetLabel, id, count: state.accountsData[id].length }),
                    confirmText: t('account.deleteConfirm'), cancelText: t('common.cancel'), tone: 'danger'
                });
                if (!confirmed) return;
                const latest = resolveStoredAccountState(readAccountStorageSnapshot()).state;
                if (['accountsData', 'accountsTraining', 'accountMeta'].some(key =>
                    JSON.stringify(state[key][id]) !== JSON.stringify(latest[key][id]))) continue;
                clearSklandSavedAccounts(id);
                commitAccountState(createRemovedAccountState(latest, id));
                refreshAccountStateUi(true);
                refreshSklandSyncControls();
                document.getElementById('prts-add-account')?.focus({ preventScroll: true });
                showPrtsToast(t('account.deletedToast'), 'success');
                return;
            }
        } catch (error) {
            showPrtsToast(t('account.deleteFailed'), 'error', error.message);
        }
    }

    function getAccountSklandSyncMeta(id) {
        const accountId = normalizeAccountId(id);
        return normalizeSklandSyncMeta(accountMeta?.[accountId]?.skland);
    }

    function getAccountSklandImportSummary(id) {
        const accountId = normalizeAccountId(id);
        const skland = getAccountSklandSyncMeta(accountId);
        if (!skland) return null;

        return {
            accountId,
            accountLabel: getAccountLabel(accountId),
            ...skland
        };
    }

    function formatAccountSklandTitle(id) {
        const accountId = normalizeAccountId(id);
        const label = getAccountLabel(accountId);
        const lines = [
            t('account.titleSwitchTo', { label, id: accountId }),
            t('account.countText', { count: getAccountOperatorCount(accountId) })
        ];
        if (!isEnglishLocale()) {
            const skland = getAccountSklandSyncMeta(accountId);
            const sklandSummary = formatSklandSyncSummary(skland, { includeDetail: true });
            if (sklandSummary) lines.push(sklandSummary);
        }
        return lines.join('\n');
    }


    function registerAccountsDataChangeListener() {
        if (typeof GM_addValueChangeListener !== 'function') return;
        GM_addValueChangeListener(ACCOUNTS_DATA_KEY, (_name, oldValue, newValue, remote) => {
            if (!remote || oldValue === newValue) return;
            refreshOwnedOpsFromStorage();
        });
    }

    function refreshOwnedOpsFromStorage() {
        loadOwnedOps();
        if (isSklandHost()) refreshAccountControls();
        else refreshAccountStateUi();
        refreshSklandSyncControls();
    }
