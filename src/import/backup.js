    function getBackupPreferences() {
        return {
            filterMode: CONFIG.filterMode,
            trainingCheck: CONFIG.trainingCheck,
            displayMode: CONFIG.displayMode,
            config: Object.fromEntries(Object.entries(CONFIG_DEFINITIONS)
                .filter(([, definition]) => definition.group || definition.backup)
                .map(([key]) => [key, CONFIG[key]])),
            floatingPosition: parseFloatingPosition(CONFIG.floatingPosition)
        };
    }

    function buildAccountsBackup() {
        const state = getCurrentAccountState();

        return {
            type: ACCOUNT_BACKUP_TYPE,
            version: ACCOUNT_BACKUP_VERSION,
            exportedAt: new Date().toISOString(),
            activeAccountId: state.activeAccountId,
            nextAccountId: state.nextAccountId,
            accountsData: state.accountsData,
            accountsTraining: state.accountsTraining,
            accountMeta: state.accountMeta,
            preferences: getBackupPreferences()
        };
    }

    function formatBackupTimestamp(date) {
        const pad = value => String(value).padStart(2, '0');
        return [
            date.getFullYear(),
            pad(date.getMonth() + 1),
            pad(date.getDate())
        ].join('') + '-' + [
            pad(date.getHours()),
            pad(date.getMinutes()),
            pad(date.getSeconds())
        ].join('');
    }

    function downloadJsonFile(fileName, payload) {
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 0);
    }

    function handleExportAccountsBackup() {
        try {
            const backup = buildAccountsBackup();
            const fileName = `better-prts-plus-backup-${formatBackupTimestamp(new Date())}.json`;
            downloadJsonFile(fileName, backup);
            showPrtsToast(t('backup.exportedToast'), 'success', fileName);
        } catch (error) {
            console.error('[Better PRTS] 导出全部配置失败', error);
            showPrtsToast(t('backup.exportFailed'), 'error', error instanceof Error ? error.message : t('common.unknownError'));
        }
    }

    function normalizeBackupPreferences(value) {
        const raw = isPlainRecord(value) ? value : {};
        const rawConfig = isPlainRecord(raw.config) ? raw.config : {};
        const config = normalizeConfig({
            ...rawConfig, filterMode: raw.filterMode, trainingCheck: raw.trainingCheck,
            displayMode: raw.displayMode, floatingPosition: raw.floatingPosition
        });
        return {
            filterMode: config.filterMode,
            trainingCheck: config.trainingCheck,
            displayMode: config.displayMode,
            config: Object.fromEntries(Object.entries(CONFIG_DEFINITIONS)
                .filter(([, definition]) => definition.group || definition.backup)
                .map(([key]) => [key, config[key]])),
            floatingPosition: config.floatingPosition
        };
    }

    function parseAccountsBackup(value) {
        if (Array.isArray(value)) {
            throw new Error(t('backup.errSingleRoster'));
        }
        if (!isPlainRecord(value)) {
            throw new Error(t('backup.errInvalid'));
        }
        if (value.type !== ACCOUNT_BACKUP_TYPE || value.version !== ACCOUNT_BACKUP_VERSION) {
            throw new Error(t('backup.errMismatch'));
        }

        return {
            ...createAccountState(value),
            preferences: normalizeBackupPreferences(value.preferences)
        };
    }

    function formatAccountsBackupSummary(backup) {
        const formatLabel = id => backup.accountMeta[id].labelSource === 'default'
            ? t('account.defaultLabel', { id })
            : backup.accountMeta[id].label;
        const lines = [
            t('backup.summaryLead', { count: getAccountIds(backup.accountsData).length }),
            t('backup.summarySwitch', { label: formatLabel(backup.activeAccountId) }),
            ''
        ];

        getAccountIds(backup.accountsData).forEach(id => {
            lines.push(t('backup.summaryAccountLine', { label: formatLabel(id), count: backup.accountsData[id].length }));
        });
        lines.push('');
        lines.push(t('backup.summaryConfirm'));
        return lines.join('\n');
    }

    function applyAccountsBackup(backup) {
        const nextState = createAccountState(backup);
        const preferences = normalizeBackupPreferences(backup.preferences);
        const nextConfig = normalizeConfig({ ...preferences.config, ...preferences });
        const previous = new Map([
            [SKLAND_SYNC_KEY, GM_getValue(SKLAND_SYNC_KEY, JSON.stringify(readSklandSyncStore()))],
            [ACCOUNTS_DATA_KEY, GM_getValue(ACCOUNTS_DATA_KEY, serializeAccountState(getCurrentAccountState()))],
            [CONFIG_KEY, GM_getValue(CONFIG_KEY, JSON.stringify(normalizeConfig(CONFIG)))]
        ]);
        const written = [];
        try {
            clearSklandSavedAccounts();
            written.push(SKLAND_SYNC_KEY);
            GM_setValue(ACCOUNTS_DATA_KEY, serializeAccountState(nextState));
            written.push(ACCOUNTS_DATA_KEY);
            GM_setValue(CONFIG_KEY, JSON.stringify(nextConfig));
        } catch {
            let rollbackFailed = false;
            for (const key of written.reverse()) {
                // 账号未能还原时，不能把旧凭据重新绑定到已改变的账号。
                if (key === SKLAND_SYNC_KEY && rollbackFailed) continue;
                try { GM_setValue(key, previous.get(key)); } catch { rollbackFailed = true; }
            }
            if (rollbackFailed) {
                publishAccountState(resolveStoredAccountState(readAccountStorageSnapshot()).state);
                Object.assign(CONFIG, normalizeConfig(GM_getValue(CONFIG_KEY)));
                refreshAccountStateUi(true);
                refreshSklandSyncControls();
                syncPageScaffold();
                throw new Error(t('backup.errPartialRollback'));
            }
            throw new Error(t('backup.errSaveFailed'));
        }
        publishAccountState(nextState);
        Object.assign(CONFIG, nextConfig);
        Object.entries(CONFIG_DEFINITIONS).forEach(([key, definition]) => {
            if (definition.reloadOnDisable && CONFIG[key]) enabledReloadSettings.add(key);
        });

        refreshAccountStateUi(true);
        refreshSklandSyncControls();
        syncPageScaffold();
        document.querySelectorAll(BP_SELECTORS.portal).forEach(enhancePopover);
    }

    function handleImportAccountsBackup() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = e => {
            const file = e.target.files[0];
            if (!file) return;

            if (file.size > ACCOUNT_BACKUP_MAX_BYTES) {
                showPrtsToast(t('backup.fileTooLarge'), 'error', t('backup.fileTooLargeDetail'));
                return;
            }

            const reader = new FileReader();
            reader.onload = async event => {
                try {
                    const parsed = safeJsonParse(event.target.result, null);
                    const backup = parseAccountsBackup(parsed);
                    const confirmed = await showPrtsConfirm({
                        title: t('backup.importTitle'),
                        message: formatAccountsBackupSummary(backup),
                        confirmText: t('import.confirmBtn'),
                        cancelText: t('common.cancel'),
                        tone: 'danger'
                    });
                    if (!confirmed) return;

                    applyAccountsBackup(backup);
                    showPrtsToast(t('backup.importedToast'), 'success', t('backup.importedDetail', { label: getAccountLabel(activeAccountId) }));
                } catch (error) {
                    console.error('[Better PRTS] 导入全部配置失败', error);
                    showPrtsToast(t('backup.importFailed'), 'error', error instanceof Error ? error.message : t('common.unknownError'));
                }
            };
            reader.onerror = () => {
                showPrtsToast(t('backup.importFailed'), 'error', reader.error?.message || t('import.cannotReadFile'));
            };
            reader.readAsText(file);
        };
        input.click();
    }
