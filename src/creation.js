import {icon} from './icons.js'
import {title,row,escapeText} from './components.js'
import {fixed,daily,cash,modes} from './economy.js'
import {smartSalary,rates,rateDefault} from './fleet.js'
import {familyFor,families,preset,tenureFor,parseSalary,property} from './origin.js'

export function identity(role={name:'',age:'',salary:''}){
  return title('工牌上的你','id')+
    `<p class="dim">杭州，2026 年。你刚发完这个月的第一个版本。</p>
    <form id="identity" autocomplete="off">
      <label>姓名或昵称<input name="name" type="text" required maxlength="16" value="${escapeText(role.name)}" placeholder="你的名字" autocapitalize="off"></label>
      <div class="roleFields"><label>年龄（岁）<input name="age" type="number" min="18" max="65" step="1" required inputmode="numeric" value="${role.age}" placeholder="18–65"></label>
      <label>裁员前月薪（元）<input name="salary" type="text" maxlength="16" inputmode="decimal" required value="${role.salary}" placeholder="17000 或 17k"></label></div>
      <div id="match" aria-live="polite"></div>
      <div class="actions"><button class="btn gold" type="submit">看看家里的账 ${icon('arrow')}</button></div>
      <p class="note">昵称、收入和账本只保存在本机。</p>
    </form>`
}
export function readIdentity(form,initial){
  const input=form.elements
  const salary=parseSalary(input.salary.value),age=input.age.valueAsNumber
  const name=input.name.value.trim()
  input.name.setCustomValidity(!name?'给自己取个名字吧':name.length>16?'昵称最多输入 16 个字':'')
  input.salary.setCustomValidity(Number.isInteger(salary)&&salary>=1&&salary<=999999?'':'输入 1 至 999999 元，例如 17000 或 17k')
  if(!input.name.validity.valid||!input.age.validity.valid||!input.salary.validity.valid)return null
  const same=initial?.age===age
  return {name,age,salary,family:same?initial.family:familyFor(age),years:same?initial.years:tenureFor(age)}
}
export function match(role){
  if(!role)return '<small>填好昵称、年龄和月薪，就能生成你的故事。</small>'
  const plan=preset(role)
  return `<div class="inset profileMatch">
    <small>按年龄和月薪生成 · 下一步可修改</small>
    ${row(icon('home')+' 住处',plan.zone+(plan.mortgage?'':'租房'))}
    ${row(icon('car')+' 座驾',plan.model+(role.salary>=smartSalary?' · L2.9智驾':' · 手动驾驶'))}
    ${row(icon('heart')+' 家庭',families[role.family])}
  </div>`
}
export function budget(role,config,level){
  const fields=[['money','手头存款'],['mortgage','房贷月供'],['car','车贷月供'],['living','其他每月固定开支']]
  const plan=preset(role),values=config||plan
  return title('家里的账','wallet','identity')+`<div class="row briefName"><span>${escapeText(role.name)} · ${role.age} 岁</span><b>月薪 ${cash(role.salary)}</b></div>
    <form id="setup" autocomplete="off">
    <div class="familyFields"><label>家里都有谁<select name="family">${families.map((a,i)=>`<option value="${i}" ${role.family===i?'selected':''}>${a}</option>`).join('')}</select></label>
    <label>这家公司工龄（年）<input name="years" type="number" step="1" min="1" max="${Math.max(1,role.age-18)}" required inputmode="numeric" value="${role.years}"></label></div>
    <label class="rate ownSelect">名下车辆<select name="noCar"><option value="0">${plan.model} · ${role.salary>=smartSalary?'L2.9智驾':'手动驾驶'}</option><option value="1" ${values.noCar?'selected':''}>无车 · 跑网约车时再租</option></select></label>
    <div id="assets"></div>
    <div class="inputGrid">${fields.map(([n,label])=>`<label>${label}（元）<input name="${n}" type="number" inputmode="numeric" required min="0" max="99999999" step="1" value="${values[n]}"></label>`).join('')}</div>
    <div class="inset" id="estimate"></div>
    <label class="rate">时间与单价倍率<select name="rate">${rates.map(n=>`<option value="${n}" ${n===(config?.rate??rateDefault)?'selected':''}>${n}× · ${n===60?'1 秒 = 1 分钟':n===1?'实时驾驶':n<=10?'手动驾驶':'快进'}</option>`).join('')}</select></label>
    <div class="tabs">${modes.map((m,i)=>`<button type="button" data-act="level-${i}" class="${level===i?'selected':''}">${m.name}</button>`).join('')}</div>
    <small id="levelHint">${modes[level].desc}</small>
    <div class="actions"><button class="btn gold" type="submit">${icon('play')}进入序章</button></div>
    <div class="note">虚构剧情含少量粗口。房价、股价为故事设定。</div></form>`
}
export function readBudget(form,role,level){
  const values=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]))
  const {years,family,...config}=values
  return {role:{...role,years,family},config:{...config,level,noCar:!!config.noCar,car:config.noCar?0:config.car}}
}
const roleText=role=>role.salary>=smartSalary?'自有车支持 L2.9智驾，使用时另收订单报酬的 7.5%。':'原月薪低于 ¥15,000，自己的车只能手动驾驶。'
export function updateBudget(form,identity,level){
  const car=form.elements.car
  const none=form.elements.noCar.value==='1'
  if(none!==car.disabled){
    if(none){car.dataset.previous=car.value;car.value='0'}
    else car.value=car.dataset.previous||preset(identity).car
    car.disabled=none
  }
  const {role,config:c}=readBudget(form,identity,level)
  const a=property(role,c)
  form.querySelector('#assets').innerHTML=`<small>${a.home}${a.rental?' · 房租计入日常开支':''}<br>${c.noCar?'普通车月租 ¥2,800，智驾车 ¥4,500。':roleText(role)}</small>`
  form.querySelector('#estimate').innerHTML=row('每月固定支出',cash(fixed(c)))+
    row('每天平均需净赚',cash(daily(c)),'goldtext')+
    `<small>10 日还房贷，20 日还车贷，其他开销每天扣。<br>${c.rate===60?'现实 1 秒 = 游戏 1 分钟':'现实 1 秒 = 游戏 '+c.rate+' 秒'}，¥5 订单折算 ${cash(5*c.rate)}。路上可随时调速。</small>`
  return {role,config:c}
}
