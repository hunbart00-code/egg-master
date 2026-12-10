// node에서 브라우저 스크립트(config/questions/engine)를 한 번에 불러오는 도우미
const fs = require('fs');
const path = require('path');
const vm = require('vm');
module.exports = function load() {
  const dir = path.join(__dirname, '..', 'src');
  const code = ['config.js', 'questions.js', 'engine.js', 'content.js']
    .map(f => fs.readFileSync(path.join(dir, f), 'utf8').replace(/^'use strict';/m, ''))
    .join('\n') +
    '\n;globalThis.__G = { MOVE, EM, CT, CONFIG, GRADES, TIERS, TRAITS, WORLDS, PETS, PET_BY, PETS_BY_WORLD, RELICS, RELIC_BY, UPGRADES, DEX_TOTAL, DEFAULT_QUESTIONS, TIER_BY, GRADE_BY, TRAIT_BY, evoName, EVO_NAMES, SUBJECTS, GRADES_Q };';
  const ctx = { console, TextEncoder, TextDecoder, btoa, atob, Date, Math, JSON };
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'bundle.js' });
  return ctx.__G;
};
