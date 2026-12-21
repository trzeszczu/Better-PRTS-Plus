    function findBilibiliUrl(text) {
        const match = String(text || '').match(/(?:【.*?】\s*)?(https?:\/\/(?:www\.)?(?:bilibili\.com\/video\/|b23\.tv\/)[^\s<"']+)/i);
        return match ? { fullText: match[0], url: match[1] } : null;
    }

    function extractAndRemoveBilibiliUrl(container) {
        const link = Array.from(container.querySelectorAll('a[href]'))
            .find(anchor => findBilibiliUrl(anchor.href));
        if (link) {
            const url = findBilibiliUrl(link.href).url;
            link.remove();
            return url;
        }

        const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
        let textNode = walker.nextNode();
        while (textNode) {
            const match = findBilibiliUrl(textNode.nodeValue);
            if (match) {
                textNode.nodeValue = textNode.nodeValue.replace(match.fullText, '').trim();
                return match.url;
            }
            textNode = walker.nextNode();
        }
        return null;
    }

    function trimTrailingDescriptionNoise(container) {
        while (container.lastChild) {
            const node = container.lastChild;
            if (node.nodeType === Node.TEXT_NODE && node.nodeValue.trim() === '') {
                node.remove();
            } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'BR') {
                node.remove();
            } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'P' && node.textContent.trim() === '') {
                node.remove();
            } else {
                break;
            }
        }
    }

    function wrapDescriptionContent(descContainer) {
        const content = document.createElement('div');
        content.className = 'prts-desc-content';

        while (descContainer.firstChild) {
            content.appendChild(descContainer.firstChild);
        }
        if (content.textContent.trim() === '') {
            content.textContent = typeof t === 'function' ? t('card.noDescription') : '暂无文字描述';
        }
        descContainer.appendChild(content);
    }

    function cleanBilibiliLinks(cardInner) {
        if (!CONFIG.cleanLink) return;
        const descContainer = cardInner.querySelector('.grow.text-gray-700, .prts-desc-wrapper');
        if (!descContainer || descContainer.dataset.biliProcessed) return;

        const videoUrl = extractAndRemoveBilibiliUrl(descContainer);
        trimTrailingDescriptionNoise(descContainer);

        if (videoUrl) {
            const btnContainer = document.createElement('div');
            btnContainer.className = 'prts-video-box';

            const linkBtn = document.createElement('a');
            linkBtn.href = videoUrl;
            linkBtn.target = "_blank";
            linkBtn.rel = "noopener noreferrer";
            linkBtn.className = 'prts-bili-link';
            linkBtn.setAttribute('aria-label', typeof t === 'function' ? t('card.openVideoAria') : '打开参考视频');
            linkBtn.appendChild(createPrtsIcon('playVideo'));
            linkBtn.appendChild(document.createTextNode(typeof t === 'function' ? t('card.refVideo') : '参考视频'));
            linkBtn.onclick = (e) => e.stopPropagation();

            btnContainer.appendChild(linkBtn);
            if (descContainer.parentNode) {
                descContainer.parentNode.insertBefore(btnContainer, descContainer.nextSibling);
            }
        }

        descContainer.dataset.biliProcessed = "true";
    }

    function collapseCardDescription(cardInner) {
        if (!CONFIG.collapseDescription) return;
        const descContainer = cardInner.querySelector('.grow.text-gray-700');
        if (!descContainer || descContainer.classList.contains('prts-desc-wrapper')) return;
        wrapDescriptionContent(descContainer);
        descContainer.classList.add('prts-desc-wrapper');
        descContainer.classList.remove('grow');
        descContainer.style.width = '100%';
        descContainer.tabIndex = 0;
        descContainer.setAttribute('aria-label', typeof t === 'function' ? t('card.descriptionAria') : '作业描述');
        descContainer.onclick = event => {
            if (!event.target.closest('a, button')) descContainer.classList.add('prts-desc-dismissed');
        };
        descContainer.onblur = event => {
            // 原站关闭详情会还原焦点，此次还原不应重新展开描述。
            if (!event.relatedTarget?.closest?.('.bp4-overlay, .bp6-overlay')) descContainer.classList.remove('prts-desc-dismissed');
        };
    }

    function addStageBadge(cardInner) {
        if (!CONFIG.stageBadge) return;

        const heading = cardInner.querySelector(`h4, h5, ${BP_SELECTORS.heading}`);
        const stageCodeSpan = cardInner.querySelector('.flex.whitespace-pre .inline-block.font-bold.my-auto');

        if (heading && !heading.querySelector('.prts-level-badge')) {
            const titleTextNode = heading.querySelector('.whitespace-nowrap.overflow-hidden.text-ellipsis') || heading;
            const currentText = titleTextNode.textContent.trim();

            let badgeText = null;
            let titleCleanText = currentText;

            const rawCode = stageCodeSpan ? stageCodeSpan.textContent.trim() : "";
            const isInternalId = rawCode.includes('_') || (rawCode.length > 5 && /^[a-z]+$/.test(rawCode.replace(/\d/g, '')));

            if (rawCode && !isInternalId) {
                badgeText = rawCode;
                const escapedCode = rawCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp(`^\\s*(?:\\[|【)?\\s*${escapedCode}\\s*(?:\\]|】)?\\s*(?:[-_=:：|]\\s*|\\s+)?`, 'i');
                titleCleanText = currentText.replace(regex, '');
            } else {
                // 支持带横杠的 PA-1、PA-EX-1、1-7、S4-1，以及省略横杠的 PA5、LE10。
                // 关卡号可带方括号，如 [PA-1]、【PA-1】。
                const fallbackRegex = /^(?:\[|【)?(([A-Za-z0-9]{1,6}(?:-[A-Za-z0-9]{1,4})*-\d{1,3})|([A-Za-z]{2,5}\d{1,3}))(?:\]|】)?\s*(?:[-_=:：|]\s*|\s+(?!$))?(.*)$/i;

                const match = currentText.match(fallbackRegex);
                if (match) {
                    badgeText = match[1].toUpperCase(); // 提取到的关卡号，并统一转为大写 (如 pa-5 -> PA-5)
                    titleCleanText = match[4].trim();   // 剥离出真实的标题文本
                }
            }

            if (badgeText) {
                if (titleCleanText !== currentText) titleTextNode.textContent = titleCleanText;

                const badge = document.createElement('span');
                badge.className = 'prts-level-badge';
                badge.textContent = badgeText;
                badge.title = badgeText;
                heading.insertBefore(badge, heading.firstChild);
            }
        }
    }

    function getStageFilter() {
        const filterCard = findSearchInputGroup()?.closest(BP_SELECTORS.card);
        const icon = filterCard?.querySelector('[data-icon="area-of-interest"], .bp4-icon-area-of-interest, .bp6-icon-area-of-interest');
        let fiber = getFiberNode(icon);
        let levels = [];
        for (let depth = 0; fiber && depth < 30; depth++, fiber = fiber.return) {
            const props = fiber.memoizedProps;
            if (Array.isArray(props?.items)) levels = props.items;
            if (typeof props?.value === 'string' && typeof props.onChange === 'function') return { onChange: props.onChange, levels, value: props.value };
        }
        return null;
    }

    function applyStageFilter(stageName) {
        const filter = getStageFilter();
        if (!filter) {
            showPrtsToast(
                typeof t === 'function' ? t('card.cannotFilterStage') : '无法应用关卡筛选',
                'error',
                typeof t === 'function' ? t('card.cannotFilterStageDetail') : '请刷新页面后重试'
            );
            return false;
        }
        // 原站筛选器只列出普通关卡，突袭和磨难作业也应选中对应的普通关卡。
        const normalStageName = stageName.replace(/#f#$/, '').replace('bossrush_tm', 'bossrush_');
        const level = filter.levels.find(item => item.stageId === stageName || item.stageId === normalStageName ||
            item.levelId === stageName || item.name === stageName || item.catThree === stageName);
        filter.onChange(level?.stageId || stageName);
        return true;
    }

    function syncCardStageFilters(cardInner) {
        if (!CONFIG.clickStageFilter && !cardInner.querySelector('.prts-stage-filter')) return;

        const badge = cardInner.querySelector('.prts-level-badge');
        const levelTag = Array.from(cardInner.querySelectorAll(BP_SELECTORS.tag))
            .find(tag => tag.querySelector('.inline-block.font-bold.my-auto'));
        let stageName = extractOperationFromFiber(cardInner)?.parsedContent?.stageName;
        let fiber = getFiberNode(levelTag);
        for (let depth = 0; fiber && depth < 15; depth++, fiber = fiber.return) {
            if (typeof fiber.memoizedProps?.level?.stageId === 'string') {
                stageName = fiber.memoizedProps.level.stageId;
                break;
            }
        }
        if (typeof stageName !== 'string' || !stageName.trim()) {
            stageName = levelTag?.querySelector('.inline-block.font-bold.my-auto')?.textContent || badge?.textContent || '';
        }
        stageName = stageName.trim();
        const enabled = CONFIG.clickStageFilter && stageName && Boolean(getStageFilter());
        const targets = new Set([badge, levelTag, ...cardInner.querySelectorAll('.prts-stage-filter')].filter(Boolean));
        targets.forEach(target => {
            if (!enabled) {
                if (!target.classList.contains('prts-stage-filter')) return;
                target.classList.remove('prts-stage-filter');
                ['role', 'tabindex', 'aria-label'].forEach(name => target.removeAttribute(name));
                target.onclick = null;
                target.onkeydown = null;
                return;
            }
            target.classList.add('prts-stage-filter');
            target.setAttribute('role', 'button');
            target.setAttribute('tabindex', '0');
            const label = badge?.textContent || levelTag?.querySelector('.inline-block.font-bold.my-auto')?.textContent || stageName;
            target.setAttribute('aria-label', typeof t === 'function' ? t('card.filterStageAria', { label }) : `筛选关卡：${label}`);
            target.onclick = event => {
                if (!CONFIG.clickStageFilter) return;
                event.preventDefault();
                event.stopPropagation();
                applyStageFilter(stageName);
            };
            target.onkeydown = event => {
                if (event.key === 'Enter' || event.key === ' ') target.onclick(event);
            };
        });
    }

    function replaceCardOperatorAvatars(cardInner) {
        if (!CONFIG.operatorAvatars) return;
        const labelDiv = Array.from(cardInner.querySelectorAll('div'))
            .find(div => {
                const text = div.textContent.trim();
                return text === '干员/干员组' || text === 'Operators/Groups';
            });

        if (labelDiv) {
            const tagsContainer = labelDiv.nextElementSibling;
            if (tagsContainer) {
                const tags = tagsContainer.querySelectorAll(BP_SELECTORS.tag);
                let grid = tagsContainer.querySelector('.prts-op-grid');
                if (grid && !Array.from(tags).some(tag => !tag.dataset.opExtracted)) return;
                if (!grid) {
                    grid = document.createElement('div');
                    grid.className = 'prts-op-grid';
                    tagsContainer.insertBefore(grid, tagsContainer.firstChild);
                }

                tags.forEach(tag => {
                    if (tag.dataset.opExtracted) return;

                    const rawText = tag.textContent.trim();
                    const cleanText = rawText.replace(/^\[|\]$/g, '');
                    const parsed = typeof parseOperatorTagText === 'function'
                        ? parseOperatorTagText(rawText)
                        : (() => {
                            const parts = cleanText.split(/\s+/);
                            const nameKey = parts[0] || '';
                            const id = OP_ID_MAP[nameKey] || '';
                            return { nameKey, extraInfo: parts[1] || '', id, cnName: id ? nameKey : '' };
                        })();
                    const nameKey = parsed.nameKey;
                    const extraInfo = parsed.extraInfo || '';
                    const opId = parsed.id;
                    const cnName = parsed.cnName || nameKey;
                    const displayName = opId && typeof getOperatorDisplayName === 'function'
                        ? getOperatorDisplayName(cnName)
                        : nameKey;

                    let newItem = null;

                    if (opId) {
                        newItem = document.createElement('div');
                        newItem.className = 'prts-op-item';
                        const img = document.createElement('img');
                        img.src = `/assets/operator-avatars/webp96/${opId}.webp`;
                        img.className = 'prts-op-img';
                        img.loading = "lazy";
                        img.alt = cnName;
                        newItem.title = `${displayName}${extraInfo ? ' ' + extraInfo : ''}`;
                        newItem.setAttribute('aria-label', newItem.title);
                        newItem.appendChild(img);
                    } else if (nameKey.length > 0) {
                        reportUnknownOperatorName(nameKey, { source: 'card', example: cleanText });
                        newItem = document.createElement('div');
                        newItem.className = 'prts-op-text';
                        newItem.textContent = nameKey;
                        newItem.title = `${nameKey}${extraInfo ? ' ' + extraInfo : ''}`;
                        newItem.setAttribute('aria-label', newItem.title);
                    }

                    if (newItem && extraInfo) {
                        const badge = document.createElement('div');
                        badge.className = 'prts-op-skill';
                        badge.textContent = extraInfo;
                        newItem.appendChild(badge);
                    }

                    if (!newItem) return;

                    const interactiveWrapper = tag.closest(BP_SELECTORS.popoverTarget);
                    const tooltipText = `${opId ? displayName : nameKey}${extraInfo ? ' ' + extraInfo : ''}`;
                    if (interactiveWrapper) {
                        if (!interactiveWrapper.hasAttribute('tabindex')) interactiveWrapper.tabIndex = 0;
                        interactiveWrapper.title = tooltipText;
                        interactiveWrapper.setAttribute('aria-label', interactiveWrapper.title);
                        grid.appendChild(interactiveWrapper);
                        interactiveWrapper.replaceChildren();
                        interactiveWrapper.appendChild(newItem);
                    } else {
                        newItem.setAttribute('data-prts-tooltip', tooltipText);
                        newItem.tabIndex = 0;
                        grid.appendChild(newItem);
                        tag.style.display = 'none';
                    }

                    tag.dataset.opExtracted = "true";
                });
            }
        }
    }

    function refreshResourceViews() {
        if (CONFIG.operatorAvatars) {
            document.querySelectorAll('.prts-op-text').forEach(item => {
                const name = item.firstChild?.textContent.trim();
                const id = typeof resolveOperatorIdByText === 'function' ? resolveOperatorIdByText(name) : OP_ID_MAP[name];
                if (!id) return;
                const cnName = (typeof OP_ID_TO_NAME !== 'undefined' && OP_ID_TO_NAME[id]) || name;
                const skill = item.querySelector('.prts-op-skill');
                const img = document.createElement('img');
                img.src = `/assets/operator-avatars/webp96/${id}.webp`;
                img.className = 'prts-op-img';
                img.loading = 'lazy';
                img.alt = cnName;
                item.classList.replace('prts-op-text', 'prts-op-item');
                item.replaceChildren(img);
                if (skill) item.appendChild(skill);
            });
        }
        requestFilterUpdate();
    }

    function enhancePopover(portalNode) {
        if (!CONFIG.popoverAvatars) return;
        const content = portalNode.querySelector(BP_SELECTORS.popoverContent);
        if (!content || content.dataset.optimized) return;

        const wrapper = content.closest(BP_SELECTORS.popover);
        if (wrapper && (
            wrapper.classList.contains('bp4-suggest-popover') ||
            wrapper.classList.contains('bp6-suggest-popover') ||
            wrapper.classList.contains('bp4-select-popover') ||
            wrapper.classList.contains('bp6-select-popover')
        )) {
            return;
        }

        if (window.location.pathname.startsWith('/create')) {
            if (content.querySelector(BP_SELECTORS.menuOrItem)) return;
        }

        const text = content.innerText.trim();
        const cleanText = text.replace(/^->\s*/, '');
        const firstEntry = cleanText.split(/[,，]/)[0].trim();
        const firstParsed = typeof parseOperatorTagText === 'function'
            ? parseOperatorTagText(firstEntry)
            : (() => {
                const firstWord = firstEntry.split(/\s+/)[0] || '';
                return { id: OP_ID_MAP[firstWord] || '' };
            })();
        const isSingleOperator = Boolean(firstParsed.id);
        const hasOperatorSeparator = text.includes(',') || text.includes('，');

        if (!text.startsWith('->') && !hasOperatorSeparator && !isSingleOperator) return;

        const rawList = cleanText.split(/[,，]\s*/);
        const validOps = [];
        let hasUnknownOps = false;

        rawList.forEach(entry => {
            const trimmed = entry.trim();
            if (!trimmed) return;
            const parsed = typeof parseOperatorTagText === 'function'
                ? parseOperatorTagText(trimmed)
                : (() => {
                    const parts = trimmed.split(/\s+/);
                    const name = parts[0] || '';
                    const id = OP_ID_MAP[name] || '';
                    return { nameKey: name, extraInfo: parts[1] || '', id, cnName: id ? name : '' };
                })();
            if (!parsed.nameKey) return;

            if (parsed.id) {
                const cnName = parsed.cnName || parsed.nameKey;
                const displayName = typeof getOperatorDisplayName === 'function' ? getOperatorDisplayName(cnName) : cnName;
                validOps.push({ name: displayName, cnName, id: parsed.id, skill: parsed.extraInfo || '' });
            } else {
                hasUnknownOps = true;
                reportUnknownOperatorName(parsed.nameKey, { source: 'popover', example: cleanText });
            }
        });

        if (!hasUnknownOps && validOps.length > 0) {
            content.replaceChildren();
            const grid = document.createElement('div');
            grid.className = 'prts-popover-grid';

            validOps.forEach(op => {
                const item = document.createElement('div');
                item.className = 'prts-popover-item';
                const skillText = op.skill
                    ? ` (${typeof t === 'function' ? t('card.popoverSkill', { skill: op.skill }) : `技能 ${op.skill}`})`
                    : '';
                item.title = `${op.name}${skillText}`;
                item.tabIndex = 0;
                item.setAttribute('aria-label', item.title);

                const img = document.createElement('img');
                img.src = `/assets/operator-avatars/webp96/${op.id}.webp`;
                img.className = 'prts-popover-img';
                img.alt = op.cnName;

                item.appendChild(img);
                if (op.skill) {
                    const badge = document.createElement('div');
                    badge.className = 'prts-popover-skill';
                    badge.innerText = op.skill;
                    item.appendChild(badge);
                }
                grid.appendChild(item);
            });

            content.appendChild(grid);
            content.dataset.optimized = "true";
        }
    }


    function createDialogTag(text) {
        const tag = document.createElement('span');
        tag.classList.add('prts-dialog-tag');
        const tr = (key, fallback) => typeof t === 'function' ? t(key) : fallback;

        if (text.includes('升级') || text.includes('优化') || text.includes('更新') || /update|upgrade|improv|optimiz/i.test(text)) {
            tag.classList.add('prts-tag-update');
            tag.textContent = tr('tag.update', '更新');
        } else if (text.includes('修复') || text.includes('问题') || /bug|fix|issue|maint/i.test(text)) {
            tag.classList.add('prts-tag-fix');
            tag.textContent = tr('tag.fix', '维护');
        } else if (text.includes('活动') || text.includes('关卡') || /event|stage/i.test(text)) {
            tag.classList.add('prts-tag-event');
            tag.textContent = tr('tag.event', '活动');
        } else {
            tag.classList.add('prts-tag-note');
            tag.textContent = tr('tag.note', '通知');
        }

        return tag;
    }

    function optimizeDialogContent() {
        if (!CONFIG.announcementTags) return;
        const dialog = document.querySelector(BP_SELECTORS.dialog);
        if (!dialog || dialog.dataset.contentOptimized) return;

        const title = dialog.querySelector(BP_SELECTORS.heading);
        if (title && (title.innerText.includes('公告') || /announcement/i.test(title.innerText))) {
            const contentBody = dialog.querySelector('.markdown-body');
            if (contentBody) {
                const headers = contentBody.querySelectorAll('h2');
                headers.forEach(h2 => {
                    if (!h2.querySelector('.prts-dialog-tag')) {
                        h2.insertBefore(createDialogTag(h2.textContent), h2.firstChild);
                    }
                });
            }
            dialog.dataset.contentOptimized = "true";
        }
    }
