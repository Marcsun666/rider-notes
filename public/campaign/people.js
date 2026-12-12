// Role keys are stable across saves. Public character names follow the author's cast list.
export const roles={rider:'骑手',mentor:'带教师傅',rookie:'同站新人',cook:'面馆店员',guest:'值班顾客',chief:'站长',family:'母亲',scene:'现场',phone:'骑手端',desk:'值班台'};
export const names={rider:'周立衡',mentor:'陆建平',rookie:'许志远',cook:'沈文韬',guest:'顾明康',chief:'蒋维东',family:'叶晓宁'};
export const person=role=>names[role]||roles[role]||role;
