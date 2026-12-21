// ==UserScript==
// @name         Better-PRTS-Plus (Global / EN)
// @namespace    https://github.com/trzeszczu/Better-PRTS-Plus
// @version      4.5.0
// @description  Filter PRTS Plus operations by owned operators and training with Global/EN MAA JSON import, EN/ZH UI, avatars, and dark mode support.
// @author       一只摆烂的42 (upstream) / trzeszczu (Global fork)
// @match        https://zoot.plus/*
// @match        https://prts.plus/*
// @match        https://www.skland.com/*
// @match        https://skland.com/*
// @icon         https://prts.plus/favicon.ico
// @homepage     https://github.com/trzeszczu/Better-PRTS-Plus
// @supportURL   https://github.com/trzeszczu/Better-PRTS-Plus/issues
// @updateURL    https://raw.githubusercontent.com/trzeszczu/Better-PRTS-Plus/main/Better-PRTS-Plus.user.js
// @downloadURL  https://raw.githubusercontent.com/trzeszczu/Better-PRTS-Plus/main/Better-PRTS-Plus.user.js
// @grant        GM_info
// @grant        GM_openInTab
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_addValueChangeListener
// @connect      zonai.skland.com
// @connect      github.com
// @connect      release-assets.githubusercontent.com
// @connect      raw.githubusercontent.com
// @connect      cdn.jsdelivr.net
// @connect      gh-proxy.com
// @connect      ghfast.top
// @run-at       document-body
// @license      GPL-3.0 License
// ==/UserScript==

/*
    Better-PRTS-Plus (Global / EN fork)
    Upstream Copyright (C) 2023-2026  ntgmc
*/

(function() {
    'use strict';

