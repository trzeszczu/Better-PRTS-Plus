    function saveFilterPreference(key, value) {
        const previous = CONFIG[key];
        CONFIG[key] = value;
        try {
            saveConfig();
            return true;
        } catch {
            CONFIG[key] = previous;
            showPrtsToast(t('filter.saveFailed'), 'error', t('filter.saveFailedDetail'));
            return false;
        }
    }

    function toggleDisplayMode() {
        if (!saveFilterPreference('displayMode', CONFIG.displayMode === 'GRAY' ? 'HIDE' : 'GRAY')) return false;
        injectFilterControls();
        requestFilterUpdate({ scope: 'display' });
        return true;
    }

    function toggleFilter(mode) {
        if (ownedOpsSet.size === 0) {
            showPrtsToast(t('filter.importFirst'), 'warning', t('filter.currentAccount', { label: getAccountLabel(activeAccountId) }));
            return;
        }
        if (!saveFilterPreference('filterMode', normalizeFilterMode(CONFIG.filterMode === mode ? 'NONE' : mode))) return;
        updateFilterButtonStyles();
        requestFilterUpdate({ scope: 'match' });
    }

    function toggleTrainingCheck() {
        if (ownedOpsSet.size === 0) {
            showPrtsToast(t('filter.importFirst'), 'warning', t('filter.currentAccount', { label: getAccountLabel(activeAccountId) }));
            return;
        }
        if (!saveFilterPreference('trainingCheck', !CONFIG.trainingCheck)) return;
        updateFilterButtonStyles();
        requestFilterUpdate({ scope: 'match' });
    }

    function applySidebarCollapse() {
        const wrapper = document.querySelector('.docs-content-wrapper');
        if (!wrapper) return;
        const layoutContainer = wrapper.firstElementChild;
        if (layoutContainer && layoutContainer.classList.contains('flex')) {
            const collapsed = CONFIG.hideSidebar && !isFilterDisabledPage();
            layoutContainer.classList.toggle('prts-sidebar-hidden-layout', collapsed);
            layoutContainer.classList.toggle('prts-profile-compact-layout', collapsed && /^\/profile\/\d+\/?$/.test(window.location.pathname));
        }
    }

    function updateFilterButtonStyles() {
        for (const [id, active] of [['btn-any', CONFIG.filterMode === 'NONE'], ['btn-perfect', CONFIG.filterMode === 'PERFECT'],
            ['btn-support', CONFIG.filterMode === 'SUPPORT'], ['btn-training', CONFIG.trainingCheck]]) {
            const button = document.getElementById(id);
            button?.classList.toggle('prts-active', active);
            button?.setAttribute('aria-pressed', String(active));
        }
    }

    let filterResults = null;

    function renderFilterResults(stats = filterResults) {
        filterResults = stats;
        const root = getOperationListRoot();
        const list = root && root !== document ? root.querySelector('ul.grid') : null;
        const container = root === document ? document.getElementById('prts-filter-bar') : list?.parentElement;
        let results = document.getElementById('prts-filter-results');
        if (!container || isFilterDisabledPage()) {
            results?.remove();
            return;
        }
        if (!results) {
            results = document.createElement('div');
            results.id = 'prts-filter-results';
            results.setAttribute('role', 'status');
            results.setAttribute('aria-live', 'polite');
            results.setAttribute('aria-atomic', 'true');
            const summary = document.createElement('p');
            summary.className = 'prts-filter-summary';
            const empty = document.createElement('div');
            empty.className = 'prts-filter-empty';
            const message = document.createElement('p');
            message.className = 'prts-filter-empty-message';
            empty.appendChild(message);
            empty.appendChild(createPrtsButton({
                id: 'btn-filter-show-all', text: t('filter.switchToGray'), icon: 'showAll',
                onClick: () => {
                    if (!toggleDisplayMode()) return;
                    const activeRoot = getOperationListRoot();
                    (activeRoot === document ? document.getElementById('btn-setting') : activeRoot)?.focus();
                }
            }));
            results.appendChild(summary);
            results.appendChild(empty);
        }

        if (list) {
            if (list.previousElementSibling !== results) container.insertBefore(results, list);
        } else if (container.lastChild !== results) {
            container.appendChild(results);
        }

        const scope = list ? t('filter.scopeSet') : t('filter.scopePage');
        let summaryText = t('filter.counting', { scope });
        let messageText = '';
        let showAll = false;
        if (stats) {
            const filtering = ownedOpsSet.size > 0 && (CONFIG.filterMode !== 'NONE' || CONFIG.trainingCheck);
            summaryText = t('filter.totalOps', { scope, count: stats.totalCards });
            if (filtering) {
                summaryText = [
                    t('filter.scopeTotal', { scope, count: stats.totalCards }),
                    t('filter.statAvailable', { count: stats.availableCards }),
                    stats.supportCards && t('filter.statSupport', { count: stats.supportCards }),
                    stats.pendingCards && t('filter.statPending', { count: stats.pendingCards }),
                    stats.unavailableCards && t('filter.statUnavailable', { count: stats.unavailableCards })
                ].filter(Boolean).join(' · ');
            } else if (stats.totalCards) {
                summaryText += ownedOpsSet.size ? t('filter.notEnabledSuffix') : t('filter.importFirstSuffix');
            }
            if (stats.hiddenBlockedCards) summaryText += t('filter.hiddenBlockedSuffix', { count: stats.hiddenBlockedCards });
            if (stats.hiddenVideoCards) summaryText += t('filter.hiddenVideoSuffix', { count: stats.hiddenVideoCards });
            if (!filtering) summaryText += t('filter.period');

            if (!stats.totalCards) {
                messageText = list ? t('filter.emptySet') : t('filter.emptyPage');
            } else if (stats.hiddenBlockedCards && stats.hiddenBlockedCards + stats.hiddenVideoCards === stats.totalCards) {
                messageText = t('filter.allHiddenBlocked', { scope });
            } else if (stats.hiddenVideoCards === stats.totalCards) {
                messageText = t('filter.allHiddenVideo', { scope, extra: list ? '' : t('filter.allHiddenVideoExtra') });
            } else if (filtering && !stats.availableCards && !stats.supportCards) {
                if (stats.pendingCards) {
                    messageText = t('filter.onlyPending', { scope, count: stats.pendingCards });
                } else {
                    showAll = CONFIG.displayMode === 'HIDE' && !stats.visibleCards;
                    if (showAll) messageText = t('filter.allHiddenUnavailable', { scope, count: stats.unavailableCards });
                }
            }
        }

        const summary = results.querySelector('.prts-filter-summary');
        const message = results.querySelector('.prts-filter-empty-message');
        if (summary.textContent !== summaryText) summary.textContent = summaryText;
        if (message.textContent !== messageText) message.textContent = messageText;
        const empty = results.querySelector('.prts-filter-empty');
        const reset = document.getElementById('btn-filter-show-all');
        if (empty.hidden !== !messageText) empty.hidden = !messageText;
        if (reset.hidden !== !showAll) reset.hidden = !showAll;
    }

    // 工具栏的操作由固定 ID 决定。直接检查按钮内容，允许原站移除节点后逐个补回。
    function syncFilterButton(options) {
        const { id, text, icon, disabled = false, pressed, ariaLabel, title } = options;
        const button = document.getElementById(id);
        if (button?._prtsClickHandler && button.disabled === disabled && button.classList.contains('prts-btn') &&
            button.classList.contains('prts-active') === (options.active === true) &&
            button.lastChild?.classList?.contains('bp4-button-text') && button.lastChild.textContent === text &&
            (!icon || button.firstChild.dataset?.prtsIcon === icon) &&
            (pressed === undefined || button.getAttribute('aria-pressed') === String(pressed)) &&
            (!ariaLabel || button.getAttribute('aria-label') === ariaLabel) && (!title || button.title === title)) return button;
        return createPrtsButton(options);
    }

    function injectFilterControls() {
        if (isFilterDisabledPage()) {
            const existing = document.getElementById('prts-filter-bar');
            if (existing) existing.remove();
            return;
        }

        const searchInputGroup = findSearchInputGroup();
        if (!searchInputGroup) return;
        const searchRow = searchInputGroup.parentElement;
        if (!searchRow || !searchRow.parentNode) return;

        let controlBar = document.getElementById('prts-filter-bar');
        let isNew = false;
        if (!controlBar) {
            isNew = true;
            controlBar = document.createElement('div');
            controlBar.id = 'prts-filter-bar';
            controlBar.setAttribute('role', 'group');
        }
        controlBar.setAttribute('aria-label', t('filter.toolbarAria'));

        if (searchRow.nextElementSibling !== controlBar) {
            searchRow.parentNode.insertBefore(controlBar, searchRow.nextElementSibling);
        }

        let mainRow = document.getElementById('prts-filter-main-row');
        if (!mainRow) {
            mainRow = document.createElement('div');
            mainRow.id = 'prts-filter-main-row';
        }
        if (mainRow.className !== 'prts-filter-main-row') mainRow.className = 'prts-filter-main-row';
        if (mainRow.parentElement !== controlBar) controlBar.insertBefore(mainRow, controlBar.firstChild);

        let syncRow = document.getElementById('prts-filter-sync-row');
        if (!syncRow) {
            syncRow = document.createElement('div');
            syncRow.id = 'prts-filter-sync-row';
        }
        if (syncRow.className !== 'prts-filter-sync-row') syncRow.className = 'prts-filter-sync-row';
        if (syncRow.parentElement !== controlBar) controlBar.appendChild(syncRow);

        // 顺序生成元素

        // (1) 少量账号点击轮换，三个及以上直接选择。
        let accountControl;
        if (getAccountIds().length < 3) {
            const existing = document.getElementById('btn-account');
            if (existing && existing.tagName !== 'BUTTON') existing.remove();
            const label = t('account.countChip', { label: getAccountLabel(activeAccountId), count: ownedOpsSet.size });
            accountControl = syncFilterButton({
                id: 'btn-account', text: label, icon: 'account', disabled: getAccountIds().length === 1,
                ariaLabel: getAccountIds().length === 1
                    ? t('account.ariaCurrentSingle', { label })
                    : t('account.ariaCurrentSwitch', { label }),
                onClick: cycleAccount
            });
        } else {
            accountControl = createAccountSelect('btn-account', activeAccountId, event => switchAccount(Number(event.target.value)));
        }

        const activeSklandSync = isEnglishLocale() ? null : getAccountSklandSyncMeta(activeAccountId);
        let accountSyncChip = document.getElementById('prts-account-sync-chip');
        if (activeSklandSync) {
            if (!accountSyncChip) {
                accountSyncChip = document.createElement('span');
                accountSyncChip.id = 'prts-account-sync-chip';
                accountSyncChip.className = 'prts-account-sync-chip';
            }
            const summary = formatSklandSyncSummary(activeSklandSync, { compact: true });
            const detail = formatSklandSyncSummary(activeSklandSync, { includeDetail: true });
            if (accountSyncChip.textContent !== summary) accountSyncChip.textContent = summary;
            if (accountSyncChip.title !== detail) accountSyncChip.title = detail;
            if (accountSyncChip.parentElement !== syncRow) syncRow.appendChild(accountSyncChip);
        } else if (accountSyncChip) {
            accountSyncChip.remove();
        }

        // (2) 导入按钮
        const btnImport = syncFilterButton({ id: 'btn-import', text: t('filter.import'), icon: 'importOperators', onClick: handleImport });
        if (btnImport.getAttribute('aria-haspopup') !== 'dialog') btnImport.setAttribute('aria-haspopup', 'dialog');
        const btnSklandImport = syncFilterButton({ id: 'btn-skland-import', text: t('filter.sklandImport'), icon: 'skland', onClick: handleOpenSklandImport });
        const hideSklandButton = ownedOpsSet.size > 0 || isEnglishLocale();
        if (btnSklandImport.hidden !== hideSklandButton) btnSklandImport.hidden = hideSklandButton;

        // (3) 模式切换
        const displayModeText = CONFIG.displayMode === 'GRAY' ? t('filter.grayMode') : t('filter.hideMode');
        const displayModeIcon = CONFIG.displayMode === 'GRAY' ? 'grayMode' : 'hideMode';
        const btnSetting = syncFilterButton({
            id: 'btn-setting', text: displayModeText, icon: displayModeIcon, pressed: CONFIG.displayMode === 'HIDE',
            ariaLabel: t('filter.displayModeAria', { mode: displayModeText }), onClick: toggleDisplayMode
        });

        const btnAny = syncFilterButton({
            id: 'btn-any', text: t('filter.any'), ariaLabel: t('filter.anyAria'),
            onClick: () => toggleFilter('NONE'), active: CONFIG.filterMode === 'NONE', pressed: CONFIG.filterMode === 'NONE'
        });

        // (4) 完美阵容
        const btnPerfect = syncFilterButton({
            id: 'btn-perfect',
            text: t('filter.perfect'),
            icon: 'perfectSquad',
            onClick: () => toggleFilter('PERFECT'),
            active: CONFIG.filterMode === 'PERFECT',
            pressed: CONFIG.filterMode === 'PERFECT'
        });

        // (5) 允许助战
        const btnSupport = syncFilterButton({
            id: 'btn-support',
            text: t('filter.support'),
            icon: 'support',
            onClick: () => toggleFilter('SUPPORT'),
            active: CONFIG.filterMode === 'SUPPORT',
            pressed: CONFIG.filterMode === 'SUPPORT'
        });
        const btnTraining = syncFilterButton({
            id: 'btn-training', text: t('filter.training'), icon: 'trainingCheck',
            title: t('filter.trainingTitle'),
            onClick: toggleTrainingCheck, active: CONFIG.trainingCheck, pressed: CONFIG.trainingCheck
        });

        [
            ['prts-filter-accounts', t('filter.groupAccountsAria'), [accountControl, btnImport, btnSklandImport, btnSetting]],
            ['prts-filter-options', t('filter.groupOptionsAria'), [btnAny, btnPerfect, btnSupport, btnTraining]]
        ].forEach(([id, label, controls], index) => {
            let group = document.getElementById(id);
            if (!group) {
                group = document.createElement('div');
                group.id = id;
                group.className = 'prts-filter-group';
                group.setAttribute('role', 'group');
            }
            group.setAttribute('aria-label', label);
            // 原生下拉框展开时，移动它或父节点会关闭菜单并丢失焦点。
            if (mainRow.children[index] !== group) mainRow.insertBefore(group, mainRow.children[index] || null);
            controls.forEach((control, controlIndex) => {
                if (group.children[controlIndex] !== control) group.insertBefore(control, group.children[controlIndex] || null);
            });
        });

        renderFilterResults();
        if (isNew) requestFilterUpdate();
    }
