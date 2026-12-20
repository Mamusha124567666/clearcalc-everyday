(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const today = new Date();
  const isoToday = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  const plusDays = n => { const d=new Date(today); d.setDate(d.getDate()+n); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const tools = [
    {id:'time',name:'Time Duration Calculator',short:'Hours, shifts and unpaid breaks',category:'time',icon:'◷',url:'calculators/time-duration.html'},
    {id:'salary',name:'Salary Converter',short:'Hourly, weekly, monthly and yearly pay',category:'work',icon:'＄',url:'calculators/salary-converter.html'},
    {id:'percent',name:'Percentage Calculator',short:'Find a percentage or percentage change',category:'math',icon:'％',url:'calculators/percentage-calculator.html'},
    {id:'units',name:'Unit Converter',short:'Length, weight, temperature and volume',category:'conversion',icon:'⇄',url:'calculators/unit-converter.html'},
    {id:'tip',name:'Tip Calculator',short:'Tip amount, total bill and split costs',category:'work',icon:'☕',url:'calculators/tip-calculator.html'},
    {id:'discount',name:'Discount Calculator',short:'Sale price and money saved',category:'work',icon:'％',url:'calculators/discount-calculator.html'},
    {id:'date',name:'Date Difference Calculator',short:'Days and weeks between two dates',category:'time',icon:'▦',url:'calculators/date-difference.html'},
    {id:'overtime',name:'Overtime Pay Calculator',short:'Regular and overtime gross earnings',category:'work',icon:'⏱',url:'calculators/overtime-pay.html'},
    {id:'age',name:'Age Calculator',short:'Age in years, months and days',category:'time',icon:'🎂',url:'calculators/age-calculator.html'},
    {id:'loan',name:'Loan Payment Calculator',short:'Estimated monthly payment and interest',category:'work',icon:'▤',url:'calculators/loan-payment.html'}
  ];
  const fieldDefs = {
    time:[{id:'start',label:'Start time',type:'time',value:'09:00'},{id:'end',label:'End time',type:'time',value:'17:00'},{id:'break',label:'Unpaid break (minutes)',type:'number',value:'30',min:0,max:1440,step:1}],
    salary:[{id:'amount',label:'Your pay amount',type:'number',value:'20',min:0,step:'any'},{id:'frequency',label:'Pay frequency',type:'select',value:'hourly',options:[['hourly','Per hour'],['weekly','Per week'],['biweekly','Every two weeks'],['monthly','Per month'],['annual','Per year']]},{id:'hours',label:'Hours worked per week',type:'number',value:'40',min:.01,max:168,step:'any'},{id:'weeks',label:'Working weeks per year',type:'number',value:'52',min:1,max:52,step:'any'}],
    percent:[{id:'mode',label:'Calculation type',type:'select',value:'of',options:[['of','What is X% of a number?'],['change','Percentage change from A to B']]},{id:'a',label:'Percentage (%) or starting value (A)',type:'number',value:'15',step:'any'},{id:'b',label:'Number or ending value (B)',type:'number',value:'200',step:'any'}],
    units:[{id:'kind',label:'Measurement type',type:'select',value:'length',options:[['length','Length'],['weight','Weight'],['temperature','Temperature'],['volume','Volume']]},{id:'value',label:'Value to convert',type:'number',value:'10',step:'any'},{id:'from',label:'From unit',type:'select',value:'km',options:[]},{id:'to',label:'To unit',type:'select',value:'mile',options:[]}],
    tip:[{id:'bill',label:'Bill amount',type:'number',value:'60',min:0,step:'any'},{id:'tip',label:'Tip percentage (%)',type:'number',value:'18',min:0,max:1000,step:'any'},{id:'people',label:'Number of people',type:'number',value:'2',min:1,max:1000,step:1}],
    discount:[{id:'price',label:'Original price',type:'number',value:'80',min:0,step:'any'},{id:'discount',label:'Discount (%)',type:'number',value:'25',min:0,max:100,step:'any'}],
    date:[{id:'date1',label:'First date',type:'date',value:isoToday},{id:'date2',label:'Second date',type:'date',value:plusDays(14)}],
    overtime:[{id:'rate',label:'Regular hourly rate',type:'number',value:'20',min:0,step:'any'},{id:'regularHours',label:'Regular hours',type:'number',value:'40',min:0,max:168,step:'any'},{id:'overtimeHours',label:'Overtime hours',type:'number',value:'5',min:0,max:168,step:'any'},{id:'multiplier',label:'Overtime multiplier',type:'number',value:'1.5',min:1,max:5,step:'.1'}],
    age:[{id:'dob',label:'Date of birth',type:'date',value:'2000-01-01'},{id:'asof',label:'Calculate age on',type:'date',value:isoToday}],
    loan:[{id:'principal',label:'Loan amount',type:'number',value:'10000',min:0,step:'any'},{id:'annualRate',label:'Annual interest rate (%)',type:'number',value:'6',min:0,max:100,step:'any'},{id:'termYears',label:'Repayment term (years)',type:'number',value:'5',min:.01,max:50,step:'any'}]
  };
  const descriptions = {
    time:'Calculate the time between two clock times, including shifts that pass midnight, and subtract an unpaid break.',
    salary:'Convert a pay amount between hourly, weekly, biweekly, monthly and annual gross pay using your usual work hours.',
    percent:'Calculate a percentage of a number or measure the percentage increase or decrease between two values.',
    units:'Convert common measurements for length, weight, temperature and volume. Choose the measurement type and units.',
    tip:'Work out a restaurant tip, the total bill and how much each person should pay when splitting the bill evenly.',
    discount:'Calculate how much money a percentage discount saves and the final sale price.',
    date:'Find the number of calendar days and full weeks between two dates.',
    overtime:'Estimate gross pay using your hourly rate, regular hours, overtime hours and an overtime multiplier.',
    age:'Calculate age in completed years, months and days between a date of birth and a selected date.',
    loan:'Estimate a fixed monthly loan payment, total repayments and interest using a fixed annual interest rate.'
  };
  const categories = {
    work:{name:'Work & Money',icon:'＄',url:'categories/work-money.html',description:'Estimate pay, compare salary periods, calculate tips, discounts, overtime and loan repayments.',tools:['salary','tip','discount','overtime','loan']},
    time:{name:'Time & Dates',icon:'◷',url:'categories/time-dates.html',description:'Calculate work shifts, elapsed time, date differences and age.',tools:['time','date','age']},
    math:{name:'Mathematics',icon:'％',url:'categories/mathematics.html',description:'Solve common percentage questions and understand the calculation steps.',tools:['percent']},
    conversion:{name:'Unit Conversions',icon:'⇄',url:'categories/unit-conversions.html',description:'Convert common length, weight, temperature and volume measurements.',tools:['units']}
  };
  const core=window.ClearCalcCore;
  const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const countryCode=()=> $('country')?.value || 'US';
  const toolById=id=>tools.find(t=>t.id===id);
  function renderCards(list){return list.map(t=>`<a class="tool-card" href="${t.url}"><span class="tool-icon" aria-hidden="true">${t.icon}</span><span><strong>${t.name}</strong><small>${t.short}</small></span></a>`).join('');}
  function updateHomeTools(){const grid=$('homeToolGrid');if(!grid)return;const q=($('toolSearch')?.value||'').trim().toLowerCase();const filter=window.clearCalcFilter||'all';const list=tools.filter(t=>(filter==='all'||t.category===filter)&&`${t.name} ${t.short} ${t.category}`.toLowerCase().includes(q));grid.innerHTML=renderCards(list);$('toolCount').textContent=`${list.length} tool${list.length===1?'':'s'} found`;const empty=$('emptyState');if(empty)empty.style.display=list.length?'none':'block';}
  function selectMarkup(f){let options=f.options||[];if(f.id==='from'||f.id==='to'){const kind=$('f_kind')?.value||'length';options=core.units[kind].map(x=>[x[0],x[1]]);}return `<select id="f_${f.id}" name="${f.id}" data-field="${f.id}">${options.map(o=>`<option value="${escapeHtml(o[0])}" ${o[0]===f.value?'selected':''}>${escapeHtml(o[1])}</option>`).join('')}</select>`;}
  function fieldMarkup(f){const control=f.type==='select'?selectMarkup(f):`<input id="f_${f.id}" name="${f.id}" data-field="${f.id}" type="${f.type}" value="${escapeHtml(f.value)}" ${f.min!==undefined?`min="${f.min}"`:''} ${f.max!==undefined?`max="${f.max}"`:''} ${f.step!==undefined?`step="${f.step}"`:''} ${f.type==='number'?'inputmode="decimal"':''} required>`;return `<div class="field"><label for="f_${f.id}">${f.label}</label>${control}</div>`;}
  function readValues(tool){const values={};(fieldDefs[tool]||[]).forEach(f=>{const el=$(`f_${f.id}`);values[f.id]=el?el.value:'';});return values;}
  function showError(message){$('resultLabel').textContent='Check your entries';$('resultMain').textContent='Not calculated';$('resultSub').textContent='Please correct the highlighted information.';$('resultRows').innerHTML='';$('resultExplanation').textContent=message;$('calcStatus').textContent=message;$('calcStatus').classList.add('error-note');}
  function runCalculator(tool){const result=core.calculate(tool,readValues(tool),countryCode());if(result.error){showError(result.error);return;} $('resultLabel').textContent=result.label;$('resultMain').textContent=result.primary;$('resultSub').textContent=result.secondary;$('resultRows').innerHTML=result.rows.map(r=>`<div class="result-row"><span>${escapeHtml(r[0])}</span><b>${escapeHtml(r[1])}</b></div>`).join('');$('resultExplanation').textContent=result.explanation;$('calcStatus').textContent='Result updated. Change any value to recalculate.';$('calcStatus').classList.remove('error-note');}
  function refreshUnitOptions(preserve){const kind=$('f_kind')?.value||'length';['from','to'].forEach(id=>{const el=$(`f_${id}`);if(!el)return;const old=preserve?el.value:null;const opts=core.units[kind].map(u=>`<option value="${u[0]}">${u[1]}</option>`).join('');el.innerHTML=opts;const defaults={length:{from:'km',to:'mile'},weight:{from:'kg',to:'lb'},temperature:{from:'c',to:'f'},volume:{from:'l',to:'us_gal'}}[kind];el.value=(old&&core.units[kind].some(u=>u[0]===old))?old:defaults[id];});}
  function initialiseCalculator(){const app=$('calculatorApp');if(!app)return;const tool=app.dataset.tool;if(!fieldDefs[tool])return;const fields=$('calculatorFields');fields.innerHTML=fieldDefs[tool].map(fieldMarkup).join('');if(tool==='units')refreshUnitOptions(false);fields.addEventListener('input',e=>{if(e.target.id==='f_kind')refreshUnitOptions(false);runCalculator(tool);});fields.addEventListener('change',e=>{if(e.target.id==='f_kind')refreshUnitOptions(false);runCalculator(tool);});$('calculateButton').addEventListener('click',()=>runCalculator(tool));$('resetButton').addEventListener('click',()=>{fieldDefs[tool].forEach(f=>{const el=$(`f_${f.id}`);if(el)el.value=f.value;});if(tool==='units')refreshUnitOptions(false);runCalculator(tool);$('calcStatus').textContent='Values reset to the example settings.';});$('country').addEventListener('change',()=>runCalculator(tool));runCalculator(tool);}
  function initialiseCountry(){const country=$('country');if(country){country.addEventListener('change',()=>{const current=country.value;document.querySelectorAll('[data-currency-note]').forEach(el=>{el.textContent=`Money examples are displayed in ${core.country[current].currency}. This selector does not convert between currencies.`;});});}}
  function initialiseHome(){if(!$('homeToolGrid'))return;window.clearCalcFilter='all';updateHomeTools();$('toolSearch').addEventListener('input',updateHomeTools);$('homeFilters').addEventListener('click',e=>{const b=e.target.closest('button[data-filter]');if(!b)return;window.clearCalcFilter=b.dataset.filter;document.querySelectorAll('#homeFilters button').forEach(x=>x.classList.toggle('active',x===b));updateHomeTools();});}
  initialiseCountry();initialiseHome();initialiseCalculator();
})();
