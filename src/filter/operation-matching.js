    function matchOperatorGroups(requiredGroups, ownedOpsSet, usedOwnedOps, allowUnknownFallbackGroup,
        checkTraining, unknownTraining = [], lowTraining = [], trainingIssues = []) {
        const groups = requiredGroups
            .map((group, index) => {
                const allowedNames = (group.opers || [])
                    .map(o => o.name)
                    .filter(Boolean);
                const candidates = (group.opers || [])
                    .filter(op => ownedOpsSet.has(op.name) && !usedOwnedOps.has(op.name))
                    .filter(op => !checkTraining || checkTraining(op).status !== 'low')
                    .sort((left, right) => checkTraining
                        ? Number(checkTraining(left).status === 'unknown') - Number(checkTraining(right).status === 'unknown')
                        : 0)
                    .map(op => op.name);
                return {
                    index,
                    name: group.name || (typeof t === 'function' ? t('card.unnamedGroup') : '未命名干员组'),
                    candidates,
                    total: allowedNames.length
                };
            })
            .filter(group => !(allowUnknownFallbackGroup && group.total === 0));

        const groupOrder = [...groups].sort((a, b) => a.candidates.length - b.candidates.length);
        const matchedByOperator = new Map();

        function tryAssign(group, seenOperators) {
            for (const opName of group.candidates) {
                if (seenOperators.has(opName)) continue;
                seenOperators.add(opName);

                const previousGroup = matchedByOperator.get(opName);
                if (!previousGroup || tryAssign(previousGroup, seenOperators)) {
                    matchedByOperator.set(opName, group);
                    return true;
                }
            }
            return false;
        }

        const missingGroups = [];
        groupOrder.forEach(group => {
            if (!tryAssign(group, new Set())) {
                missingGroups.push(`[${group.name}]`);
                if (checkTraining) {
                    const low = (requiredGroups[group.index].opers || [])
                        .filter(op => ownedOpsSet.has(op.name) && checkTraining(op).status === 'low')
                        .map(op => {
                            const result = checkTraining(op);
                            trainingIssues.push({ name: op.name, group: group.name, ...result });
                            return `${op.name}：${result.detail}`;
                        });
                    if (low.length) lowTraining.push(`[${group.name}] ${low.join(' / ')}`);
                }
            }
        });

        matchedByOperator.forEach((group, opName) => {
            usedOwnedOps.add(opName);
            if (checkTraining) {
                const op = requiredGroups[group.index].opers.find(candidate => candidate.name === opName);
                const result = checkTraining(op);
                if (result.status === 'unknown') {
                    unknownTraining.push(`${opName}：${result.detail}`);
                    trainingIssues.push({ name: opName, group: group.name, ...result });
                }
            }
        });

        return missingGroups;
    }

    function getParsedOperationContent(operation) {
        let parsed = operation?.parsedContent;
        if (parsed == null) {
            if (operation?.opers !== undefined || operation?.groups !== undefined) {
                parsed = operation;
            } else if (typeof operation?.content === 'string' && operation.content.trim()) {
                parsed = safeJsonParse(operation.content, undefined);
                if (parsed === undefined) throw new Error('作业 JSON 格式异常。');
            }
        }

        const requiredOps = parsed?.opers ?? [];
        const requiredGroups = parsed?.groups ?? [];
        if ((parsed != null && !isPlainRecord(parsed)) ||
            !Array.isArray(requiredOps) || !Array.isArray(requiredGroups) ||
            !requiredOps.every(hasNamedOperatorEntry) ||
            !requiredGroups.every(group => isPlainRecord(group) &&
                (group.opers == null || (Array.isArray(group.opers) && group.opers.every(hasNamedOperatorEntry))))) {
            throw new Error('作业干员数据格式异常。');
        }
        return { requiredOps, requiredGroups };
    }

    function hasNamedOperatorEntry(entry) {
        return isPlainRecord(entry) && typeof entry.name === 'string' && entry.name.trim().length > 0;
    }

    function hasKnownOperatorEntry(entry) {
        return hasNamedOperatorEntry(entry) && Boolean(OP_ID_MAP[entry.name.trim()]);
    }

    function hasGroupEntry(group) {
        return hasNamedOperatorEntry(group) ||
            (Array.isArray(group?.opers) && group.opers.some(hasNamedOperatorEntry));
    }

    function hasKnownGroupCandidate(group) {
        return Array.isArray(group?.opers) && group.opers.some(hasKnownOperatorEntry);
    }

    function hasEffectiveOperationData(operation) {
        if (!operation || typeof operation !== 'object') return false;

        const { requiredOps, requiredGroups } = getParsedOperationContent(operation);
        if (operation._isFallback) {
            return requiredOps.some(hasKnownOperatorEntry) || requiredGroups.some(hasKnownGroupCandidate);
        }
        return requiredOps.some(hasNamedOperatorEntry) || requiredGroups.some(hasGroupEntry);
    }

    function checkOperatorTraining(op, training) {
        const requirements = op?.requirements;
        if (!requirements || typeof requirements !== 'object') return { status: 'ok' };
        const details = [];
        const unknown = [];
        const issues = [];
        const tr = (key, params) => t(key, params);
        const addIssue = (label, current, required, status = 'low') => {
            issues.push({ label, current, required, status });
        };
        const unknownText = tr('training.unknown');
        const levelLabel = tr('training.level');
        const eliteLabel = tr('training.elite');
        const potLabel = tr('training.potential');
        const check = (label, required, actual, isPot = false) => {
            if (!Number.isInteger(required) || required < 0) return;
            const unit = isPot ? tr('training.unitPot') : tr('training.unitLevel');
            if (!Number.isInteger(actual)) {
                unknown.push(label);
                addIssue(label, unknownText, `${required}${unit}`, 'unknown');
            } else if (actual < required) {
                details.push(`${label} ${actual}/${required}`);
                addIssue(label, `${actual}${unit}`, `${required}${unit}`);
            }
        };
        const eliteText = elite => [tr('training.elite0'), tr('training.elite1'), tr('training.elite2')][elite] ?? tr('training.eliteUnknown');
        let hasLevelDetail = false;
        if (Number.isInteger(requirements.level) && requirements.level > 0) {
            const requiredElite = Number.isInteger(requirements.elite) ? eliteText(requirements.elite) : '';
            const requiredLevelText = tr('training.levelValue', { elite: requiredElite, level: requirements.level });
            if (!Number.isInteger(training?.elite) || !Number.isInteger(training?.level)) {
                unknown.push(levelLabel);
                addIssue(levelLabel, unknownText, requiredLevelText, 'unknown');
            }
            else if (Number.isInteger(requirements.elite) && requirements.elite >= 0
                ? training.elite < requirements.elite ||
                  (training.elite === requirements.elite && training.level < requirements.level)
                : training.level < requirements.level) {
                const currentLevelText = tr('training.levelValue', { elite: eliteText(training.elite), level: training.level });
                details.push(tr('training.levelDetail', { current: currentLevelText, required: requiredLevelText }));
                addIssue(levelLabel, currentLevelText, requiredLevelText);
                hasLevelDetail = true;
            }
        }
        if (requirements.elite > 0) {
            if (!Number.isInteger(training?.elite)) {
                if (!unknown.includes(levelLabel)) {
                    unknown.push(eliteLabel);
                    addIssue(eliteLabel, unknownText, eliteText(requirements.elite).trim(), 'unknown');
                }
            } else if (training.elite < requirements.elite && !hasLevelDetail) {
                const currentElite = training.elite === 0 ? tr('training.none') : eliteText(training.elite).trim();
                const currentEliteCell = training.elite === 0 ? tr('training.unpromoted') : eliteText(training.elite).trim();
                const reqElite = eliteText(requirements.elite).trim();
                details.push(tr('training.levelDetail', { current: currentElite, required: reqElite }));
                addIssue(eliteLabel, currentEliteCell, reqElite);
            }
        }
        // 前端 parsedContent 使用驼峰字段，原始作业 JSON 使用下划线。
        const skillLevel = requirements.skillLevel ?? requirements.skill_level;
        if (Number.isInteger(skillLevel) && skillLevel > 0) {
            const skill = Number(op.skill);
            const mastery = skill >= 1 && skill <= 3 ? training?.[`skill${skill}`] : undefined;
            const actual = Number.isInteger(training?.mainSkill)
                ? training.mainSkill === 7 && skillLevel > 7
                    ? Number.isInteger(mastery) ? 7 + mastery : undefined
                    : training.mainSkill
                : undefined;
            const skillText = level => ({ 8: tr('training.m1'), 9: tr('training.m2'), 10: tr('training.m3') }[level] || tr('training.skillLevel', { level }));
            const skillLabel = Number.isInteger(skill) && skill >= 1 && skill <= 3 ? tr('training.skillLabel', { skill }) : tr('training.skillGeneric');
            if (skillLevel > 7 && (!Number.isInteger(skill) || skill < 1 || skill > 3)) {
                unknown.push(tr('training.skillIndex'));
                addIssue(tr('training.skillIndexMissing'), unknownText, skillText(skillLevel), 'unknown');
            } else if (!Number.isInteger(actual)) {
                unknown.push(tr('training.skillGeneric'));
                addIssue(skillLabel, unknownText, skillText(skillLevel), 'unknown');
            } else if (actual < skillLevel) {
                details.push(tr('training.skillDetail', { label: skillLabel, current: skillText(actual), required: skillText(skillLevel) }));
                addIssue(skillLabel, skillText(actual), skillText(skillLevel));
            }
        }
        const moduleType = { 1: 'X', 2: 'Y', 3: 'D', 4: 'A', 5: 'B' }[requirements.module];
        if (moduleType) {
            const moduleLevel = requirements.moduleLevel ?? requirements.module_level;
            check(tr('training.module', { type: moduleType }), moduleLevel > 0 ? moduleLevel : 1, training?.[`mod${moduleType}`], false);
        }
        check(potLabel, requirements.potential, training?.potential, true);
        if (details.length) return { status: 'low', detail: formatListJoin(details), issues };
        return unknown.length ? { status: 'unknown', detail: tr('training.unknownData', { fields: formatListJoin(unknown) }), issues } : { status: 'ok' };
    }

    /**
     * 干员与干员组的可用性判定
     */
    function checkOperationAvailability(operation, ownedOpsSet, filterMode, training = {}, checkTraining = false) {
        if (!ownedOpsSet || ownedOpsSet.size === 0 || (filterMode === 'NONE' && !checkTraining)) {
            return { isAvailable: true, missingCount: 0, missingOps:[], lowTraining: [], unknownTraining: [], trainingIssues: [], hasRequirements: false };
        }

        const { requiredOps, requiredGroups } = getParsedOperationContent(operation);

        if (requiredOps.length === 0 && requiredGroups.length === 0) {
            return { isAvailable: true, missingCount: 0, missingOps:[], lowTraining: [], unknownTraining: [], trainingIssues: [], hasRequirements: false };
        }

        const usedOwnedOps = new Set();
        const missingDetails =[];
        const lowTraining = [];
        const unknownTraining = [];
        const trainingIssues = [];
        const hasRequirements = [...requiredOps, ...requiredGroups.flatMap(group => group.opers || [])]
            .some(op => op?.requirements && Object.values(op.requirements).some(value => Number.isInteger(value) && value > 0));
        const trainingResults = new Map();
        const evaluate = op => {
            if (!trainingResults.has(op)) trainingResults.set(op, checkOperatorTraining(op, training[op.name]));
            return trainingResults.get(op);
        };

        requiredOps.forEach(op => {
            const opName = op.name;
            if (operation._isFallback && !OP_ID_MAP[opName]) return; // 忽略错抓的非干员词汇

            if (ownedOpsSet.has(opName)) {
                const result = checkTraining ? evaluate(op) : { status: 'ok' };
                if (result.status !== 'ok') trainingIssues.push({ name: opName, ...result });
                if (result.status === 'low') {
                    missingDetails.push(opName);
                    lowTraining.push(`${opName}：${result.detail}`);
                } else {
                    usedOwnedOps.add(opName);
                    if (result.status === 'unknown') unknownTraining.push(`${opName}：${result.detail}`);
                }
            } else {
                missingDetails.push(opName);
            }
        });

        if (requiredGroups.length > 0) {
            const missingGroups = matchOperatorGroups(requiredGroups, ownedOpsSet, usedOwnedOps, operation._isFallback,
                checkTraining ? evaluate : null, unknownTraining, lowTraining, trainingIssues);
            missingDetails.push(...missingGroups);
        }

        const missingCount = missingDetails.length;
        const isAvailable = missingCount <= (filterMode === 'SUPPORT' ? 1 : 0);

        return { isAvailable, missingCount, missingOps: missingDetails, lowTraining, unknownTraining, trainingIssues, hasRequirements };
    }
