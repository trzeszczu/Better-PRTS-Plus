    let operatorImportDialogCleanup = null;

    function getImportErrorMessage(error) {
        return error instanceof Error ? error.message : t('common.unknownError');
    }

    function formatOperatorImportDiff(diff) {
        return t('import.diffSummary', { added: diff.added, removed: diff.removed, total: diff.total });
    }

    function setOperatorImportStatus(statusEl, message, type = '') {
        if (!statusEl) return;

        const statusType = ['loading', 'success', 'warning', 'error'].includes(type) ? type : '';
        statusEl.className = `prts-import-status${statusType ? ` ${statusType}` : ''}`;
        statusEl.textContent = message;
        statusEl.setAttribute('role', statusType === 'error' ? 'alert' : 'status');
        statusEl.setAttribute('aria-live', statusType === 'error' ? 'assertive' : 'polite');
    }

    function closeOperatorImportDialog() {
        if (operatorImportDialogCleanup) {
            operatorImportDialogCleanup();
            operatorImportDialogCleanup = null;
            return;
        }

        document.getElementById('prts-import-dialog')?.remove();
        document.getElementById('prts-import-dialog-backdrop')?.remove();
    }

    async function applyImportedOperatorNames(accountId, names, sourceLabel, statusEl, training = {}) {
        const targetAccountId = normalizeAccountId(accountId);
        const sanitizedNames = sanitizeOperatorNames(names);
        if (sanitizedNames.length === 0) {
            const message = t('import.noValidData');
            setOperatorImportStatus(statusEl, message, 'warning');
            showPrtsToast(t('import.noValidDataTitle'), 'warning', t('import.noValidDataDetail'));
            return false;
        }

        const nextState = await confirmOperatorImport(targetAccountId, sanitizedNames, training, sourceLabel);
        if (!nextState) {
            setOperatorImportStatus(statusEl, t('import.cancelled'));
            return false;
        }
        const accountLabel = nextState.accountMeta[targetAccountId].labelSource === 'default'
            ? t('account.defaultLabel', { id: targetAccountId })
            : nextState.accountMeta[targetAccountId].label;
        const diff = getOperatorImportDiff(nextState.accountsData[targetAccountId], sanitizedNames);
        const diffText = formatOperatorImportDiff(diff);
        const sourceText = t('import.sourcePrefix', { source: sourceLabel || t('import.sourceDefault') });
        const unrecognizedNames = sanitizedNames.filter(name => !Object.prototype.hasOwnProperty.call(OP_ID_MAP, name));
        const recognitionText = t('import.recognitionSummary', {
            recognized: sanitizedNames.length - unrecognizedNames.length,
            unrecognized: unrecognizedNames.length
        });

        nextState.accountsData[targetAccountId] = sanitizedNames;
        nextState.accountsTraining[targetAccountId] = training;
        commitAccountState(nextState);
        refreshAccountStateUi();

        const type = unrecognizedNames.length ? 'warning' : 'success';
        const message = t(unrecognizedNames.length ? 'import.doneUnrecognized' : 'import.doneSuccess', { label: accountLabel });
        const detail = [diffText, sourceText, recognitionText];
        if (unrecognizedNames.length) {
            detail.push(
                t('import.unrecognizedList', { list: formatListJoin(unrecognizedNames) }),
                t('import.unrecognizedHint')
            );
        }
        setOperatorImportStatus(statusEl, `${message}\n${detail.join('\n')}`, type);
        showPrtsToast(message, type, detail.join('\n'));
        return true;
    }

    function readOperatorImportFile(accountId, file, statusEl) {
        if (!file) return Promise.resolve(false);

        if (file.size > OPERATOR_IMPORT_MAX_BYTES) {
            const message = t('import.fileTooLarge');
            setOperatorImportStatus(statusEl, message, 'error');
            showPrtsToast(t('import.failedTitle'), 'error', message);
            return Promise.resolve(false);
        }

        setOperatorImportStatus(statusEl, t('import.readingFile', { name: file.name || t('import.defaultFileName') }), 'loading');
        return new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = async event => {
                try {
                    const { names, training } = parseImportedOperators(event.target.result, file.name);
                    resolve(await applyImportedOperatorNames(accountId, names, file.name || t('import.sourceFile'), statusEl, training));
                } catch (error) {
                    const message = getImportErrorMessage(error);
                    console.error('[Better PRTS] 导入干员数据失败', error);
                    setOperatorImportStatus(statusEl, t('import.failedStatus', { message }), 'error');
                    showPrtsToast(t('import.failedTitle'), 'error', message);
                    resolve(false);
                }
            };
            reader.onerror = () => {
                const message = reader.error?.message || t('import.cannotReadFile');
                setOperatorImportStatus(statusEl, t('import.failedStatus', { message }), 'error');
                showPrtsToast(t('import.failedTitle'), 'error', message);
                resolve(false);
            };
            reader.readAsText(file);
        });
    }

    function openOperatorImportDialog() {
        const existingDialog = document.getElementById('prts-import-dialog');
        if (existingDialog) {
            existingDialog.querySelector('.prts-import-textarea')?.focus();
            return;
        }

        const targetAccountId = normalizeAccountId(activeAccountId);
        const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const backdrop = document.createElement('div');
        backdrop.id = 'prts-import-dialog-backdrop';

        const dialog = document.createElement('div');
        dialog.id = 'prts-import-dialog';
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('aria-labelledby', 'prts-import-dialog-title');
        dialog.setAttribute('aria-describedby', 'prts-import-dialog-help');

        const head = document.createElement('div');
        head.className = 'prts-import-head';

        const headingWrap = document.createElement('div');
        const title = document.createElement('h2');
        title.id = 'prts-import-dialog-title';
        title.className = 'prts-import-title';
        title.textContent = t('import.dialogTitle', { label: getAccountLabel(targetAccountId) });
        const subtitle = document.createElement('p');
        subtitle.className = 'prts-import-subtitle';
        subtitle.textContent = t('import.dialogSubtitle');
        headingWrap.appendChild(title);
        headingWrap.appendChild(subtitle);

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'prts-import-close';
        closeBtn.setAttribute('aria-label', t('import.closeAria'));
        closeBtn.appendChild(createPrtsIcon('close'));
        closeBtn.onclick = closeOperatorImportDialog;

        head.appendChild(headingWrap);
        head.appendChild(closeBtn);

        const body = document.createElement('div');
        body.className = 'prts-import-body';

        const label = document.createElement('label');
        label.className = 'prts-import-label';
        label.htmlFor = 'prts-import-textarea';
        label.textContent = t('import.pasteLabel');

        const textarea = document.createElement('textarea');
        textarea.id = 'prts-import-textarea';
        textarea.className = 'prts-import-textarea';
        textarea.spellcheck = false;
        textarea.placeholder = t('import.pastePlaceholder');

        const help = document.createElement('p');
        help.id = 'prts-import-dialog-help';
        help.className = 'prts-import-help';
        help.textContent = t('import.helpText');

        const actions = document.createElement('div');
        actions.className = 'prts-import-actions';

        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.json,.txt,application/json,text/plain';
        fileInput.hidden = true;

        const fileBtn = document.createElement('button');
        fileBtn.type = 'button';
        fileBtn.className = 'prts-import-action';
        fileBtn.textContent = t('import.chooseFile');
        fileBtn.onclick = () => fileInput.click();

        const pasteBtn = document.createElement('button');
        pasteBtn.type = 'button';
        pasteBtn.className = 'prts-import-action primary';
        pasteBtn.textContent = t('import.importPasted');

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'prts-import-action';
        cancelBtn.textContent = t('common.close');
        cancelBtn.onclick = closeOperatorImportDialog;

        const status = document.createElement('div');
        status.className = 'prts-import-status';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        status.textContent = t('import.initialStatus');

        const setBusy = busy => {
            sklandBtn.disabled = busy;
            fileBtn.disabled = busy;
            pasteBtn.disabled = busy;
        };

        fileInput.onchange = async event => {
            const file = event.target.files?.[0];
            if (!file) return;
            setBusy(true);
            await readOperatorImportFile(targetAccountId, file, status);
            setBusy(false);
            fileInput.value = '';
        };

        pasteBtn.onclick = async () => {
            const rawText = textarea.value;
            if (!rawText.trim()) {
                const message = t('import.emptyPaste');
                setOperatorImportStatus(status, message, 'error');
                showPrtsToast(t('import.emptyPasteTitle'), 'error', message);
                textarea.focus();
                return;
            }

            setBusy(true);
            try {
                const { names, training } = parseImportedOperators(rawText, '');
                await applyImportedOperatorNames(targetAccountId, names, t('import.sourcePaste'), status, training);
            } catch (error) {
                const message = getImportErrorMessage(error);
                console.error('[Better PRTS] 粘贴导入干员数据失败', error);
                setOperatorImportStatus(status, t('import.failedStatus', { message }), 'error');
                showPrtsToast(t('import.failedTitle'), 'error', message);
            } finally {
                setBusy(false);
            }
        };

        const sources = document.createElement('div');
        sources.className = 'prts-import-sources';
        const sklandBtn = createPrtsButton({
            className: 'prts-import-action', text: t('filter.sklandImport'),
            icon: 'skland', title: t('import.sklandBtnTitle'), onClick: handleOpenSklandImport
        });
        sklandBtn.hidden = isEnglishLocale();
        sources.appendChild(sklandBtn);
        sources.appendChild(fileBtn);
        actions.appendChild(pasteBtn);
        actions.appendChild(cancelBtn);

        body.appendChild(sources);
        body.appendChild(label);
        body.appendChild(textarea);
        body.appendChild(help);
        body.appendChild(actions);
        body.appendChild(fileInput);
        body.appendChild(status);

        dialog.appendChild(head);
        dialog.appendChild(body);
        backdrop.appendChild(dialog);

        backdrop.addEventListener('click', event => {
            if (event.target === backdrop) closeOperatorImportDialog();
        });

        const handleKeydown = event => {
            if (event.isComposing || event.keyCode === 229) {
                event.stopPropagation();
                return;
            }
            if (document.getElementById('prts-modal')) return;
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                closeOperatorImportDialog();
            }
            if (event.key === 'Tab') {
                const focusable = getFocusableDialogElements(dialog);
                if (focusable.length === 0) return;
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        };
        document.addEventListener('keydown', handleKeydown, true);
        operatorImportDialogCleanup = () => {
            document.removeEventListener('keydown', handleKeydown, true);
            backdrop.remove();
            if (previousFocus?.isConnected) previousFocus.focus();
        };

        document.body.appendChild(backdrop);
        textarea.focus();
    }

    function handleImport() {
        openOperatorImportDialog();
    }

    function handleOpenSklandImport() {
        let opened = null;
        try {
            opened = window.open(SKLAND_HOME_URL, '_blank');
            if (opened) opened.opener = null;
        } catch (error) {
            opened = null;
        }
        showPrtsToast(
            opened ? t('import.sklandOpened') : t('import.sklandTryOpen'),
            opened ? 'success' : 'warning',
            opened ? t('import.sklandOpenedDetail') : t('import.sklandFallbackDetail')
        );
    }
