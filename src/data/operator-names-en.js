    // [Global / EN] 干员英文名称与 ID 反向映射（与上游 resources/data.json 解耦，便于合并上游更新）
    // BEGIN GENERATED EN OPERATOR NAMES
    const OP_EN_NAME_BY_ID = {"char_002_amiya":"Amiya","char_003_kalts":"Kal'tsit","char_009_12fce":"12F","char_010_chen":"Ch'en","char_017_huang":"Blaze","char_1011_lava2":"Lava the Purgatory","char_1012_skadi2":"Skadi the Corrupting Heart","char_1013_chen2":"Ch'en the Holungday","char_1014_nearl2":"Nearl the Radiant Knight","char_1015_aglna2":"Angelina the Mellow Wish","char_1016_agoat2":"Eyjafjalla the Hvít Aska","char_1019_siege2":"Vina Victoria","char_101_sora":"Sora","char_1020_reed2":"Reed the Flame Shadow","char_1021_kroos2":"Kroos the Keen Glint","char_1022_flwr2":"Perfumer the Distilled","char_1023_ghost2":"Specter the Unchained","char_1024_hbisc2":"Hibiscus the Purifier","char_1026_gvial2":"Gavial the Invincible","char_1027_greyy2":"Greyy the Lightningbearer","char_1028_texas2":"Texas the Omertosa","char_1029_yato2":"Kirin R Yato","char_102_texas":"Texas","char_1030_noirc2":"Rathalos S Noir Corne","char_1031_slent2":"Silence the Paradigmatic","char_1032_excu2":"Executor the Ex Foedere","char_1033_swire2":"Swire the Elegant Wit","char_1034_jesca2":"Jessica the Liberated","char_1035_wisdel":"Wiš'adel","char_1036_fang2":"Fang the Fire-Sharpened","char_1038_whitw2":"Lappland the Decadenza","char_1039_thorn2":"Thorns the Lodestar","char_103_angel":"Exusiai","char_1040_blaze2":"Blaze the Igniting Spark","char_1041_angel2":"Exusiai the New Covenant","char_1042_phatm2":"Tragodia","char_1043_leizi2":"Leizi the Thunderbringer","char_1044_hsgma2":"Hoshiguma the Breacher","char_1045_svash2":"SilverAsh the Reignfrost","char_1046_sbell2":"Pramanix the Prerita","char_1047_halo2":"Astgenne the Lightchaser","char_1048_orchd2":"Violet Mizutsune Orchid","char_1049_catap2":"Zinogre S Catapult","char_1050_chen3":"Ch'en the Dawnstreak","char_1051_headb2":"Zima the Raging Tide","char_1052_kalts2":"Kal'tsit Esperanta","char_106_franka":"Franka","char_107_liskam":"Liskarm","char_108_silent":"Silence","char_109_fmout":"Gitano","char_110_deepcl":"Deepcolor","char_112_siege":"Siege","char_113_cqbw":"W","char_115_headbr":"Zima","char_117_myrrh":"Myrrh","char_118_yuki":"Shirayuki","char_120_hibisc":"Hibiscus","char_121_lava":"Lava","char_122_beagle":"Beagle","char_123_fang":"Fang","char_124_kroos":"Kroos","char_126_shotst":"Meteor","char_127_estell":"Estelle","char_128_plosis":"Ptilopsis","char_129_bluep":"Blue Poison","char_130_doberm":"Dobermann","char_131_flameb":"Flamebringer","char_133_mm":"May","char_134_ifrit":"Ifrit","char_135_halo":"Astgenne","char_136_hsguma":"Hoshiguma","char_137_brownb":"Beehunter","char_140_whitew":"Lappland","char_141_nights":"Haze","char_143_ghost":"Specter","char_144_red":"Projekt Red","char_145_prove":"Provence","char_147_shining":"Shining","char_148_nearl":"Nearl","char_149_scave":"Scavenger","char_1502_crosly":"Crownslayer","char_150_snakek":"Cuora","char_151_myrtle":"Myrtle","char_154_morgan":"Morgan","char_155_tiger":"Indra","char_157_dagda":"Dagda","char_158_milu":"Firewatch","char_159_peacok":"Conviction","char_163_hpsts":"Vulcan","char_164_nightm":"Nightmare","char_166_skfire":"Skyfire","char_171_bldsk":"Warfarin","char_172_svrash":"SilverAsh","char_173_slchan":"Cliffheart","char_174_slbell":"Pramanix","char_179_cgbird":"Nightingale","char_180_amgoat":"Eyjafjalla","char_181_flower":"Perfumer","char_183_skgoat":"Earthspirit","char_185_frncat":"Mousse","char_187_ccheal":"Gavial","char_188_helage":"Hellagur","char_190_clour":"Vermeil","char_192_falco":"Plume","char_193_frostl":"Frostleaf","char_194_leto":"Leto","char_195_glassb":"Istina","char_196_sunbr":"Gummy","char_197_poca":"Rosa","char_198_blackd":"Courier","char_199_yak":"Matterhorn","char_2012_typhon":"Typhon","char_2013_cerber":"Ceobe","char_2014_nian":"Nian","char_2015_dusk":"Dusk","char_201_moeshd":"Croissant","char_2023_ling":"Ling","char_2024_chyue":"Chongyue","char_2025_shu":"Shu","char_2026_yu":"Yu","char_2027_wang":"Wang","char_202_demkni":"Saria","char_204_platnm":"Platinum","char_206_gnosis":"Gnosis","char_208_melan":"Melantha","char_209_ardign":"Cardigan","char_210_stward":"Steward","char_211_adnach":"Adnachiel","char_212_ansel":"Ansel","char_213_mostma":"Mostima","char_214_kafka":"Kafka","char_215_mantic":"Manticore","char_218_cuttle":"Andreana","char_219_meteo":"Meteorite","char_220_grani":"Grani","char_222_bpipe":"Bagpipe","char_225_haak":"Aak","char_226_hmau":"Hung","char_230_savage":"Savage","char_235_jesica":"Jessica","char_236_rope":"Rope","char_237_gravel":"Gravel","char_240_wyvern":"Vanilla","char_241_panda":"FEater","char_242_otter":"Mayer","char_243_waaifu":"Waai Fu","char_245_cello":"Virtuosa","char_248_mgllan":"Magallan","char_249_mlyss":"Muelsyse","char_250_phatom":"Phantom","char_252_bibeak":"Bibeak","char_253_greyy":"Greyy","char_254_vodfox":"Shamare","char_258_podego":"Podenco","char_260_durnar":"Dur-nar","char_261_sddrag":"Reed","char_263_skadi":"Skadi","char_264_f12yin":"Mountain","char_265_sophia":"Whislash","char_271_spikes":"Arene","char_272_strong":"Jaye","char_274_astesi":"Astesia","char_275_breeze":"Breeze","char_277_sqrrel":"Shaw","char_278_orchid":"Orchid","char_279_excu":"Executor","char_281_popka":"Popukar","char_282_catap":"Catapult","char_283_midn":"Midnight","char_284_spot":"Spot","char_285_medic2":"Lancet-2","char_286_cast3":"Castle-3","char_289_gyuki":"Matoimaru","char_290_vigna":"Vigna","char_291_aglina":"Angelina","char_293_thorns":"Thorns","char_294_ayer":"Ayerscarpe","char_297_hamoni":"Harmonie","char_298_susuro":"Sussurro","char_300_phenxi":"Fiammetta","char_301_cutter":"Cutter","char_302_glaze":"Ambriel","char_304_zebra":"Heavyrain","char_306_leizi":"Leizi","char_308_swire":"Swire","char_311_mudrok":"Mudrock","char_322_lmlee":"Lee","char_325_bison":"Bison","char_326_glacus":"Glaucus","char_328_cammou":"Click","char_332_archet":"Archetto","char_333_sidero":"Sideroca","char_336_folivo":"Scene","char_337_utage":"Utage","char_338_iris":"Iris","char_340_shwaz":"Schwarz","char_341_sntlla":"Santalla","char_343_tknogi":"Tsukinogi","char_344_beewax":"Beeswax","char_345_folnic":"Folinic","char_346_aosta":"Aosta","char_347_jaksel":"Jackie","char_348_ceylon":"Ceylon","char_349_chiave":"Chiave","char_350_surtr":"Surtr","char_355_ethan":"Ethan","char_356_broca":"Broca","char_358_lisa":"Suzuran","char_362_saga":"Saga","char_363_toddi":"Toddifons","char_365_aprl":"April","char_366_acdrop":"Aciddrop","char_367_swllow":"GreyThroat","char_369_bena":"Bena","char_373_lionhd":"Leonhardt","char_376_therex":"THRM-EX","char_377_gdglow":"Goldenglow","char_378_asbest":"Asbestos","char_379_sesa":"Sesa","char_381_bubble":"Bubble","char_383_snsant":"Snowsant","char_385_finlpp":"Purestream","char_388_mint":"Mint","char_391_rosmon":"Rosmontis","char_393_toledo":"de Toledo","char_394_hadiya":"Hadiya","char_4000_jnight":"'Justice Knight'","char_4004_pudd":"Pudding","char_4006_melnte":"Melanite","char_4009_irene":"Irene","char_400_weedy":"Weedy","char_4010_etlchi":"Entelechia","char_4011_lessng":"Lessing","char_4013_kjera":"Kjera","char_4014_lunacu":"Lunacub","char_4015_spuria":"Spuria","char_4016_kazema":"Kazemaru","char_4017_puzzle":"Puzzle","char_4019_ncdeer":"Nine-Colored Deer","char_401_elysm":"Elysium","char_4023_rfalcn":"Kestrel","char_4025_aprot2":"Shalem","char_4026_vulpis":"Vulpisfoglia","char_4027_heyak":"Ho'olheyak","char_402_tuye":"Tuye","char_4031_liesel":"Ripresa","char_4032_provs":"Proviso","char_4036_forcer":"Enforcer","char_4037_demetr":"Bellone","char_4039_horn":"Horn","char_4040_rockr":"Rockrock","char_4041_chnut":"Chestnut","char_4042_lumen":"Lumen","char_4043_erato":"Erato","char_4045_heidi":"Heidi","char_4046_ebnhlz":"Ebenholz","char_4047_pianst":"Czerny","char_4048_doroth":"Dorothy","char_4051_akkord":"Akkord","char_4052_surfer":"Surfer","char_4054_malist":"Minimalist","char_4055_bgsnow":"Pozëmka","char_4056_titi":"Titi","char_4058_pepe":"Pepe","char_405_absin":"Absinthe","char_4062_totter":"Totter","char_4063_quartz":"Quartz","char_4064_mlynar":"Młynar","char_4065_judge":"Penance","char_4066_highmo":"Highmore","char_4067_lolxh":"Luo Xiaohei","char_4071_peper":"Paprika","char_4072_ironmn":"Stainless","char_4077_palico":"Terra Research Commission","char_4078_bdhkgt":"Jieyun","char_4079_haini":"Lucilla","char_4080_lin":"Lin","char_4081_warmy":"Warmy","char_4082_qiubai":"Qiubai","char_4083_chimes":"Wind Chimes","char_4087_ines":"Ines","char_4088_hodrer":"Hoederer","char_4091_ulika":"U-Official","char_4093_frston":"Friston-3","char_4098_vvana":"Viviana","char_4100_caper":"Caper","char_4102_threye":"Valarqvin","char_4104_coldst":"Coldshot","char_4105_almond":"Almond","char_4106_bryota":"Bryophyta","char_4107_vrdant":"Verdant","char_4109_baslin":"Bassline","char_4110_delphn":"Delphine","char_4114_harold":"Harold","char_4116_blkkgt":"Degenbrecher","char_4117_ray":"Ray","char_4119_wanqin":"Wanqing","char_411_tomimi":"Tomimi","char_4121_zuole":"Zuo Le","char_4122_grabds":"Grain Buds","char_4123_ela":"Ela","char_4124_iana":"Iana","char_4125_rdoc":"Doc","char_4126_fuze":"Fuze","char_4130_luton":"Lutonada","char_4131_odda":"Odda","char_4132_ascln":"Ascalon","char_4133_logos":"Logos","char_4134_cetsyr":"Civilight Eterna","char_4136_phonor":"PhonoR-0","char_4137_udflow":"Underflow","char_4138_narant":"Narantuya","char_4139_papyrs":"Papyrus","char_4140_lasher":"Sand Reckoner","char_4141_marcil":"Marcille","char_4142_laios":"Laios","char_4143_sensi":"Senshi","char_4144_chilc":"Chilchuck","char_4145_ulpia":"Ulpianus","char_4146_nymph":"Nymph","char_4147_mitm":"Mitm","char_4148_philae":"Philae","char_4151_tinman":"Tin Man","char_4152_morphs":"Morpheus","char_4155_talr":"Figurino","char_415_flint":"Flint","char_4162_cathy":"Catherine","char_4163_rosesa":"Rose Salt","char_4164_tecno":"Tecno","char_4165_ctrail":"Contrail","char_4166_varkis":"Varkáris","char_4169_caledo":"Caleido","char_416_zumama":"Eunectes","char_4170_hdbell":"Herdbells","char_4171_wulfen":"Wulfenite","char_4172_xingzh":"Xingzhu","char_4173_nowell":"Nowell","char_4177_brigid":"Brigid","char_4178_alanna":"Alanna","char_4179_monstr":"Mon3tr","char_4182_oblvns":"Sakiko Togawa","char_4183_mortis":"Mutsumi Wakaba","char_4184_dolris":"Uika Misumi","char_4185_amoris":"Nyamu Yūtenji","char_4186_tmoris":"Umiri Yahata","char_4187_graceb":"Gracebearer","char_4188_confes":"CONFESS-47","char_4191_tippi":"Tippi","char_4193_lemuen":"Lemuen","char_4194_rmixer":"Sankta Miksaparato","char_4195_radian":"Raidian","char_4196_reckpr":"Record Keeper","char_4198_christ":"Miss.Christine","char_4199_makiri":"Matsukiri","char_4202_haruka":"Haruka","char_4203_kichi":"Kichisei","char_4204_mantra":"Mantra","char_4207_branch":"Vetochki","char_4208_wintim":"Snegurochka","char_420_flamtl":"Flametail","char_4211_snhunt":"Snow Hunter","char_4212_nasti":"Nasti","char_4213_skybx":"Skybox","char_4214_cairn":"Cairn","char_4215_buddy":"Rhodes Island Recon","char_4217_makoto":"Makoto Yuki","char_4218_aigis":"Aegis","char_4219_yukari":"Yukari Takeba","char_421_crow":"La Pluma","char_4220_kormr":"Koromaru","char_4221_ju":"Ju","char_4222_taraxa":"Taraxacum","char_4223_botany":"Botani","char_4224_turdus":"Ukusik","char_4225_tanya":"Crackborne","char_4226_veen":"Viy","char_4227_gallus":"GALLUS²","char_4228_closur":"Closure","char_4229_aphris":"Aphrissa","char_422_aurora":"Aurora","char_4230_mcnist":"Mechanist","char_4231_clemnt":"Clementia","char_4232_hbound":"Homebound","char_4234_pedro":"Pedro","char_4235_thumpy":"Thumpy","char_4236_tmslot":"Timeslot","char_4237_jcinta":"Jacinta","char_423_blemsh":"Blemishine","char_4240_roland":"Roland","char_4241_renatu":"Renature","char_4244_tocka":"Тоска","char_4245_alga":"Ольга","char_4246_dminon":"Территория","char_4247_oxi":"Talulah","char_426_billro":"Carnelian","char_427_vigil":"Vigil","char_430_fartth":"Fartooth","char_431_ashlok":"Ashlock","char_433_windft":"Windflit","char_436_whispr":"Whisperain","char_437_mizuki":"Mizuki","char_440_pinecn":"Pinecone","char_445_wscoot":"Windscoot","char_446_aroma":"Aroma","char_449_glider":"Honeyberry","char_450_necras":"Necrass","char_451_robin":"Robin","char_452_bstalk":"Beanstalk","char_455_nothin":"Mr. Nothing","char_456_ash":"Ash","char_457_blitz":"Blitz","char_458_rfrost":"Frost","char_459_tachak":"Tachanka","char_464_cement":"Cement","char_466_qanik":"Qanipalaat","char_469_indigo":"Indigo","char_472_pasngr":"Passenger","char_473_mberry":"Mulberry","char_474_glady":"Gladiia","char_475_akafyu":"Akafuyu","char_476_blkngt":"Blacknight","char_478_kirara":"Kirara","char_479_sleach":"Saileach","char_484_robrta":"Roberta","char_485_pallas":"Pallas","char_486_takila":"Tequila","char_487_bobb":"Bobbing","char_488_buildr":"Poncirus","char_489_serum":"Corroserum","char_491_humus":"Humus","char_492_quercu":"Quercus","char_493_firwhl":"Firewhistle","char_494_vendla":"Vendela","char_496_wildmn":"Wild Mane","char_497_ctable":"Cantabile","char_498_inside":"Insider","char_499_kaitou":"Diamante","char_500_noirc":"Noir Corne","char_501_durin":"Durin","char_502_nblade":"Yato","char_503_rang":"Rangers","char_618_acrbot":"Rage Ironhide"};
    // END GENERATED EN OPERATOR NAMES

    // 职业升变形态 ID 映射到 prts.plus 使用的规范干员 ID
    const OPERATOR_ID_ALIASES = Object.freeze({
        char_1001_amiya2: 'char_002_amiya',
        char_1037_amiya3: 'char_002_amiya'
    });

    const OP_ID_TO_NAME = Object.create(null);
    const OP_EN_TO_ID = Object.create(null);

    function normalizeEnglishOperatorKey(value) {
        if (typeof value !== 'string') return '';
        return value
            .trim()
            .replace(/[łŁ]/g, 'l')
            .replace(/[øØ]/g, 'o')
            .replace(/ß/g, 'ss')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[\u2018\u2019\u0060]/g, "'")
            .replace(/\s+/g, ' ')
            .toLowerCase();
    }

    function rebuildOperatorReverseMaps() {
        Object.keys(OP_ID_TO_NAME).forEach(id => delete OP_ID_TO_NAME[id]);
        Object.entries(OP_ID_MAP).forEach(([name, id]) => {
            OP_ID_TO_NAME[id] = name;
        });
    }

    rebuildOperatorReverseMaps();

    Object.entries(OP_EN_NAME_BY_ID).forEach(([id, enName]) => {
        const key = normalizeEnglishOperatorKey(enName);
        if (key) OP_EN_TO_ID[key] = id;
    });
    ['amiya (guard)', 'amiya (medic)', 'guard amiya', 'medic amiya', 'amiya guard', 'amiya medic'].forEach(alias => {
        OP_EN_TO_ID[alias] = 'char_002_amiya';
    });

    function resolveOperatorCnNameById(id) {
        if (typeof id !== 'string') return '';
        const trimmed = id.trim();
        if (!trimmed) return '';
        const canonicalId = OPERATOR_ID_ALIASES[trimmed] || trimmed;
        return OP_ID_TO_NAME[canonicalId] || '';
    }

    function resolveOperatorCnNameByText(name) {
        if (typeof name !== 'string') return '';
        const trimmed = name.trim();
        if (!trimmed) return '';
        if (Object.prototype.hasOwnProperty.call(OP_ID_MAP, trimmed)) return trimmed;
        const id = OP_EN_TO_ID[normalizeEnglishOperatorKey(trimmed)];
        return id ? (OP_ID_TO_NAME[id] || '') : '';
    }

    function resolveOperatorIdByText(name) {
        if (typeof name !== 'string') return '';
        const trimmed = name.trim();
        if (!trimmed) return '';
        if (Object.prototype.hasOwnProperty.call(OP_ID_MAP, trimmed)) return OP_ID_MAP[trimmed];
        const id = OP_EN_TO_ID[normalizeEnglishOperatorKey(trimmed)];
        return id && OP_ID_TO_NAME[id] ? id : '';
    }

    function parseOperatorTagText(rawText) {
        const cleanText = String(rawText || '').trim().replace(/^\[|\]$/g, '').trim();
        if (!cleanText) return { nameKey: '', extraInfo: '', id: '', cnName: '' };

        const directId = resolveOperatorIdByText(cleanText);
        if (directId) {
            return { nameKey: cleanText, extraInfo: '', id: directId, cnName: OP_ID_TO_NAME[directId] || cleanText };
        }

        // 兼容英文多词干员名后接技能编号（如 "Eyjafjalla the Hvít Aska 3"）
        const trailingSkill = cleanText.match(/^(.+?)\s+(\d+)$/);
        if (trailingSkill) {
            const candidate = trailingSkill[1].trim();
            const candidateId = resolveOperatorIdByText(candidate);
            if (candidateId) {
                return { nameKey: candidate, extraInfo: trailingSkill[2], id: candidateId, cnName: OP_ID_TO_NAME[candidateId] || candidate };
            }
        }

        const parts = cleanText.split(/\s+/);
        const firstPart = parts[0];
        const firstId = resolveOperatorIdByText(firstPart);
        if (firstId) {
            return { nameKey: firstPart, extraInfo: parts.slice(1).join(' '), id: firstId, cnName: OP_ID_TO_NAME[firstId] || firstPart };
        }

        if (trailingSkill) {
            return { nameKey: trailingSkill[1].trim(), extraInfo: trailingSkill[2], id: '', cnName: '' };
        }
        return { nameKey: firstPart, extraInfo: parts[1] || '', id: '', cnName: '' };
    }

    function getOperatorDisplayName(cnName) {
        if (typeof cnName !== 'string') return String(cnName || '');
        if (typeof isEnglishLocale !== 'function' || !isEnglishLocale()) return cnName;
        if (cnName.startsWith('[') && cnName.endsWith(']')) return cnName;
        const id = OP_ID_MAP[cnName];
        return (id && OP_EN_NAME_BY_ID[id]) || cnName;
    }
