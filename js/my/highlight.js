
// 处理 keys, 排除包含 重复, 支持-
function hl_keys_minus(keys) {
    keys = keys.toLowerCase().split(' ');
    let k1, k2, tmp;
    for (let i = 0; i < keys.length; i++) {
        if (!keys[i]) continue;
        for (let j = i + 1; j < keys.length; j++) {
            if (!keys[j]) continue;
            [k1, k2] = [keys[i], keys[j]];
            if (k1[0] == '-' && k2[0] == '-') {
                tmp = k1;
                k1 = k2.slice(1);
                k2 = tmp.slice(1);
            } else if (k1[0] == '-' || k2[0] == '-') {
                continue;
            }
            if (k2.indexOf(k1) >= 0) {
                keys[i] = '';
                break;
            }
            if (k1.indexOf(k2) >= 0) {
                keys[j] = '';
            }
        }
    }
    window.hl_key_arr = keys;
    return keys;
}

/**
 * 匹配并高亮
 * @param hl_key_arr = hl_keys(keystr)
 * @return array, 如果需要字符串, 调用 .join('');
 */
function hl_replace_minus(line_origin, hl_key_arr, hl_start = '<hl>', hl_end = '</hl>') {
    let line = line_origin.toLowerCase();
    let key_bit = new Array(line.length).fill(0), key_idx;
    for (let k of hl_key_arr) {
        if (!k) continue;
        k = k.toLowerCase();
        // -: 排除k
        if(k[0] == '-') {
            if (line.indexOf(k.slice(1)) >= 0) return null;
            continue;
        }
        // 不存在k 返回
        if ((key_idx = line.indexOf(k)) < 0) return null;
        do {
            // 设置匹配到的标志位为1
            for (let i = 0; i < k.length; i++) {
                key_bit[key_idx + i] = 1;
            }
            // 没有下一个跳出循环
        } while ((key_idx = line.indexOf(k, key_idx + 1)) >= 0)
    }
    let res = [], prev_bit = 0;
    // 合并 且 加上高亮字符串
    for (let i = 0; i < line.length; i++) {
        // 原始字符 对位到 结果数组
        res[i] = line_origin[i];
        // 前后相同 无需额外操作
        if (key_bit[i] == prev_bit) continue;
        // 根据后一位0/1判断追加的是头还是尾
        res[i] = (key_bit[i] == 0 ? hl_end : hl_start ) + line_origin[i];
        prev_bit = key_bit[i];
    }
    // 尾部补漏
    if (key_bit[key_bit.length-1] == 1) {
        res[res.length-1] += hl_end; 
    }
    return res;
}

// 处理 keys, 排除包含 不支持-
function hl_keys(keys) {
    keys = keys.toLowerCase().split(' ');
    for (let i = 0; i < keys.length - 1; i++) {
        if (!keys[i]) continue;
        for (let j = i + 1; j < keys.length; j++) {
            if (!keys[j]) continue;
            if (keys[i].indexOf(keys[j]) >= 0) {
                keys[j] = '';
            }
        }
    }
    return keys.filter(k => k);
}

/**
 * 校验 strs中任意一个有key都ok
 * @test hl_check_arr([], s1, s2)
 * @param hl_key_arr ['str1', 'str2'], 要全部存在才行
 * @return bool
 */
function hl_check(hl_key_arr, title, url) {
    title = title.toLowerCase();
    url = url.toLowerCase();
    for(let k of hl_key_arr) {
        if (title.indexOf(k) < 0 && url.indexOf(k) < 0) return false;
    }
    return true;
}

/**
 * 只管高亮（不区分大小写）
 * @param hl_key_arr = hl_keys(keystr), 全小写
 * @return array, 如果需要字符串, 调用 .join('');
 */
function hl_replace(str_origin, hl_key_arr, hl_start = '<hl>', hl_end = '</hl>') {
    let str_lower = str_origin.toLowerCase();
    let key_bit = new Array(str_lower.length).fill(0), key_idx;
    for (let k of hl_key_arr) {
        key_idx = -1;
        while((key_idx = str_lower.indexOf(k, key_idx + 1)) >= 0) {
            // 设置匹配到的标志位为1
            key_bit.fill(1, key_idx, key_idx + k.length);
        }
    }
    let res = [], prev_bit = 0;
    // 合并 且 加上高亮字符串
    for (let i = 0; i < str_lower.length; i++) {
        // 原始字符 对位到 结果数组
        res[i] = str_origin[i];
        // 前后相同 无需额外操作
        if (key_bit[i] == prev_bit) continue;
        // 根据后一位0/1判断追加的是头还是尾
        res[i] = (key_bit[i] == 0 ? hl_end : hl_start ) + str_origin[i];
        prev_bit = key_bit[i];
    }
    // 尾部补漏
    if (key_bit[key_bit.length-1] == 1) {
        res[res.length-1] += hl_end; 
    }
    return res ? res.join('') : '';
}

const HightlightAnd = (function() {
    let _ruleFunc = null;
    let _wordMap = null;
    let _mainWord = null;
    class Main {
        // static aaa = null;
        /**
         * && 高亮
         * @param {*} rulrFunc 替换规则函数 (k) => { return `xxx${k}xxx`; } 参数单个k， 返回字符串
         * @returns 
         */
        constructor(ruleFunc) {
            if (typeof ruleFunc != 'function' || typeof ruleFunc('a') != 'string') {
                throw new Error('ruleFunc is not a function like: e => return "string"');
            }
            _ruleFunc = ruleFunc;
            Object.defineProperty(this, 'getMainWord', {
                value: () => _mainWord,
                writable: false,
                configurable: false
            });
            Object.defineProperty(this, 'getWordCont', {
                value: () => _wordMap ? _wordMap.size : 0,
                writable: false,
                configurable: false
            });
            Object.freeze(this);
        }
        /**
         * && 高亮
         * @param {*} keyWord 搜索词
         * @param {*} splitStr 分割符
         * @returns 
         */
        setKeyword(keyWord, splitStr = ' ') {
            if (!keyWord || !keyWord.trim()) {
                _wordMap = new Map();
                console.error('keyWord is invalid');
                return this;
            }
            let wordMap = new Map();
            // filter会直接返回Array数组， 然后forEach再遍历一遍， 并不是forEach遍历过程中调用filter
            keyWord.split(splitStr).forEach(k => {
                if (!k || wordMap.has(k = k.toLowerCase()))
                    return;
                for (const [hasK, hasV] of wordMap) {
                    if (hasK.indexOf(k) >= 0) {
                        return;
                    } else if(k.indexOf(hasK) >= 0) {
                        wordMap.delete(hasK);
                    }
                }
                wordMap.set(k, _ruleFunc(k));
            });
            for (const [hasK, hasV] of wordMap) {
                _mainWord = hasK;
                break;
            }
            _wordMap = wordMap;
            return this;
        }
        highlight(str) {
            if (!str || !(str = str.trim()))
                return null;
            let range = [], // [1,1,,,1,1,1,1,,,,,,,1,1,] 将范围点亮
                result, i, idx = 0, strLow = str.toLowerCase();
            for (let [k, v] of _wordMap) {
                result = false;
                while ((idx = strLow.indexOf(k, idx)) >= 0) {
                    result = true;
                    for (i = 0; i < k.length; i++)
                        range[idx + i] = true;
                    idx += k.length;
                }
                if (!result) return null;
            }
            result = '';
            strLow = ''; // 高亮词
            for (i = 0; i < str.length; i++) {
                if (range[i]) {
                    strLow += str[i];
                } else {
                    if (strLow) {
                        result += _ruleFunc(strLow);
                    }
                    result += str[i];
                    strLow = '';
                }
            }
            if (strLow) {
                result += _ruleFunc(strLow);
            }
            return result;
        }
    }
    return Main;
})()