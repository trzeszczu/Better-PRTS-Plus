    function normalizeBlockedUsers(value) {
        if (!Array.isArray(value)) return [];
        const users = new Map();
        for (const user of value) {
            if (!isPlainRecord(user) || !['string', 'number'].includes(typeof user.id)) continue;
            const id = String(user.id);
            if (!/^[1-9]\d*$/.test(id) || (typeof user.id === 'number' && !Number.isSafeInteger(user.id))) continue;
            const name = typeof user.name === 'string' ? user.name.trim().slice(0, 100) : '';
            users.set(id, { id, name: name || `用户 ${id}` });
        }
        return [...users.values()];
    }

    function isBlockedAuthorHidden(id) {
        if (!CONFIG.blockUsers || !CONFIG.blockedUsers.some(user => user.id === String(id))) return false;
        const profileId = window.location.pathname.match(/^\/profile\/([1-9]\d*)\/?$/)?.[1];
        return !(profileId === String(id) && new URLSearchParams(window.location.search).get('prts_blacklist') === profileId);
    }

    function setAuthorBlocked(id, name, blocked) {
        const fromProfile = document.activeElement?.closest('#prts-profile-block-controls');
        const previous = CONFIG.blockedUsers;
        CONFIG.blockedUsers = normalizeBlockedUsers([
            ...previous.filter(user => user.id !== String(id)), ...(blocked ? [{ id, name }] : [])
        ]);
        try {
            saveConfig();
        } catch {
            CONFIG.blockedUsers = previous;
            showPrtsToast(t('blacklist.saveFailed'), 'error', t('blacklist.saveFailedDetail'));
            return;
        }
        syncBlockedAuthors();
        if (fromProfile) document.querySelector('#prts-profile-block-controls button')?.focus({ preventScroll: true });
        requestFilterUpdate();
        showPrtsToast(t(blocked ? 'blacklist.blockedToast' : 'blacklist.unblockedToast'), 'success');
    }

    function syncBlockedAuthorCard(cardInner, operation) {
        const container = cardInner.parentElement?.tagName === 'LI' ? cardInner.parentElement : cardInner;
        let hidden = false;
        if (CONFIG.blockUsers && CONFIG.blockedUsers.length) {
            const id = operation?.uploaderId ?? cardInner.querySelector('.bp4-icon-user, .bp6-icon-user')?.parentElement
                ?.querySelector('a[href^="/profile/"]')?.getAttribute('href')?.match(/^\/profile\/([1-9]\d*)\/?$/)?.[1];
            hidden = isBlockedAuthorHidden(id);
        }
        container.classList.toggle('prts-blocked-content', hidden);
        return hidden;
    }

    function renderBlockedUsers() {
        const list = document.getElementById('prts-blacklist-list');
        if (!list) return;
        const lang = typeof getActiveLanguage === 'function' ? getActiveLanguage() : 'zh';
        const signature = JSON.stringify([lang, CONFIG.blockedUsers]);
        if (list.dataset.users === signature) return;
        const hadFocus = list.contains(document.activeElement);
        list.replaceChildren();
        if (!CONFIG.blockedUsers.length) {
            const empty = document.createElement('p');
            empty.className = 'prts-about-description';
            empty.textContent = t('blacklist.empty');
            list.appendChild(empty);
        }
        for (const user of CONFIG.blockedUsers) {
            const row = document.createElement('div');
            row.className = 'prts-blacklist-row';
            const link = document.createElement('a');
            link.className = 'prts-blacklist-user';
            link.href = `/profile/${user.id}?prts_blacklist=${user.id}`;
            link.textContent = user.name;
            link.title = t('blacklist.viewProfileTitle', { name: user.name, id: user.id });
            const id = document.createElement('span');
            id.className = 'prts-blacklist-id';
            id.textContent = `ID ${user.id}`;
            link.appendChild(id);
            row.appendChild(link);
            row.appendChild(createPrtsButton({
                text: t('blacklist.unblock'), ariaLabel: t('blacklist.unblockAria', { name: user.name }),
                onClick: () => setAuthorBlocked(user.id, user.name, false)
            }));
            list.appendChild(row);
        }
        list.dataset.users = signature;
        if (hadFocus) (list.querySelector('button') || document.getElementById('prts-blacklist-close')).focus();
    }

    function syncBlockedProfileControls() {
        const profileId = window.location.pathname.match(/^\/profile\/([1-9]\d*)\/?$/)?.[1];
        const layout = document.querySelector('.docs-content-wrapper > .flex');
        const heading = layout?.children[1]?.querySelector(BP_SELECTORS.heading);
        const profileCard = heading?.closest(BP_SELECTORS.card);
        let controls = document.getElementById('prts-profile-block-controls');
        if (!CONFIG.blockUsers || !profileId || !profileCard) {
            controls?.remove();
            return;
        }
        if (!controls) {
            controls = document.createElement('div');
            controls.id = 'prts-profile-block-controls';
        }
        if (controls.parentElement !== profileCard) profileCard.appendChild(controls);
        const blocked = CONFIG.blockedUsers.some(user => user.id === profileId);
        const hidden = isBlockedAuthorHidden(profileId);
        const name = heading.textContent.trim();
        const lang = typeof getActiveLanguage === 'function' ? getActiveLanguage() : 'zh';
        const signature = JSON.stringify([lang, profileId, name, blocked, hidden]);
        if (controls.dataset.user === signature) return;
        controls.replaceChildren();
        const blueprint = profileCard.classList.contains('bp6-card') ? 'bp6' : 'bp4';
        controls.appendChild(createPrtsButton({
            className: `${blueprint}-button ${blueprint}-fill ${blueprint}-minimal`,
            icon: 'blockUsers', text: t(blocked ? 'blacklist.unblock' : 'blacklist.blockUser'),
            onClick: () => setAuthorBlocked(profileId, name, !blocked)
        }));
        if (blocked) {
            const notice = document.createElement('span');
            notice.textContent = t(hidden ? 'blacklist.profileHiddenNotice' : 'blacklist.profileViewingNotice');
            controls.appendChild(notice);
        }
        controls.dataset.user = signature;
    }

    function syncBlockedOperationDetails() {
        document.querySelectorAll('.bp4-drawer, .bp6-drawer').forEach(drawer => {
            const author = Array.from(drawer.querySelectorAll('a[href^="/profile/"]'))
                .find(link => !link.closest(BP_SELECTORS.card));
            const id = author?.getAttribute('href')?.match(/^\/profile\/([1-9]\d*)\/?$/)?.[1];
            const hidden = !isFilterDisabledPage() && isBlockedAuthorHidden(id);
            drawer.classList.toggle('prts-blocked-detail', hidden);
            let notice = drawer.querySelector('.prts-blocked-detail-notice');
            if (!hidden) {
                notice?.remove();
            } else if (!notice) {
                notice = document.createElement('p');
                notice.className = 'prts-blocked-detail-notice';
                notice.setAttribute('role', 'status');
                notice.textContent = t('blacklist.detailNotice');
                const query = new URLSearchParams(window.location.search);
                query.delete('op');
                query.delete('opset');
                const back = document.createElement('a');
                back.className = 'prts-btn';
                back.href = `${window.location.pathname}${query.size ? `?${query}` : ''}`;
                back.textContent = t('blacklist.backToList');
                notice.appendChild(back);
                drawer.appendChild(notice);
            }
        });
    }

    function syncBlockedAuthors() {
        renderBlockedUsers();
        syncBlockedOperationDetails();
        if (!CONFIG.blockUsers || isFilterDisabledPage()) {
            document.querySelectorAll('.prts-blocked-content').forEach(node => node.classList.remove('prts-blocked-content'));
            document.getElementById('prts-profile-block-controls')?.remove();
            return;
        }
        document.querySelectorAll('.bp4-icon-user + a[href^="/profile/"], .bp6-icon-user + a[href^="/profile/"]')
            .forEach(author => {
                const card = author.closest(BP_SELECTORS.card);
                if (card) syncBlockedAuthorCard(card);
            });
        syncBlockedProfileControls();
    }
