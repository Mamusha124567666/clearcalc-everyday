/* ClearCalc calculation engine. All calculations run locally in the visitor's browser. */
(function (root) {
  'use strict';
  const country = {
    US: { locale: 'en-US', currency: 'USD' },
    UK: { locale: 'en-GB', currency: 'GBP' },
    CA: { locale: 'en-CA', currency: 'CAD' },
    AU: { locale: 'en-AU', currency: 'AUD' }
  };
  const number = value => value === '' || value === null || value === undefined ? NaN : Number(value);
  const fmt = value => new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 }).format(value);
  const money = (value, code) => {
    const info = country[code] || country.US;
    return new Intl.NumberFormat(info.locale, { style: 'currency', currency: info.currency, maximumFractionDigits: 2 }).format(value);
  };
  const ok = (primary, secondary, rows, explanation, label) => ({ primary, secondary, rows, explanation, label });
  const error = message => ({ error: message });
  const parseDate = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null;
    const [y, m, d] = value.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : null;
  };
  const dayISO = date => `${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,'0')}-${String(date.getUTCDate()).padStart(2,'0')}`;
  const units = {
    length: [
      ['mm','Millimetres (mm)',0.001], ['cm','Centimetres (cm)',0.01], ['m','Metres (m)',1], ['km','Kilometres (km)',1000],
      ['inch','Inches (in)',0.0254], ['foot','Feet (ft)',0.3048], ['yard','Yards (yd)',0.9144], ['mile','Miles (mi)',1609.344]
    ],
    weight: [
      ['mg','Milligrams (mg)',0.000001], ['g','Grams (g)',0.001], ['kg','Kilograms (kg)',1],
      ['oz','Ounces (oz)',0.028349523125], ['lb','Pounds (lb)',0.45359237]
    ],
    volume: [
      ['ml','Millilitres (mL)',0.001], ['l','Litres (L)',1], ['us_cup','US cups',0.2365882365],
      ['us_gal','US gallons',3.785411784], ['uk_gal','UK gallons',4.54609]
    ],
    temperature: [['c','Celsius (°C)'],['f','Fahrenheit (°F)'],['k','Kelvin (K)']]
  };

  function calculate(tool, v, countryCode) {
    const n = id => number(v[id]);
    const currency = value => money(value, countryCode);
    switch (tool) {
      case 'time': {
        const parseTime = value => /^([01]\d|2[0-3]):([0-5]\d)$/.test(value || '') ? Number(value.slice(0,2))*60 + Number(value.slice(3,5)) : NaN;
        const start = parseTime(v.start), end = parseTime(v.end), unpaid = n('break');
        if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(unpaid) || unpaid < 0 || unpaid > 1440) return error('Enter valid start and end times, and a break from 0 to 1,440 minutes.');
        let elapsed = end - start;
        if (elapsed <= 0) elapsed += 1440;
        if (unpaid > elapsed) return error('The unpaid break cannot be longer than the elapsed shift.');
        const net = elapsed - unpaid, hours = Math.floor(net/60), minutes = net%60;
        const elapsedHours = Math.floor(elapsed/60), elapsedMinutes = elapsed%60;
        return ok(`${hours}h ${minutes}m`, `${(net/60).toFixed(2)} decimal hours`, [['Elapsed time',`${elapsedHours}h ${elapsedMinutes}m`],['Unpaid break',`${unpaid} minutes`],['Paid/work time',`${hours}h ${minutes}m`]], `${elapsedHours} hours ${elapsedMinutes} minutes − ${unpaid} minutes unpaid break = ${hours} hours ${minutes} minutes. If the end time is earlier than or equal to the start time, the calculator treats it as the following day.`, 'Net time');
      }
      case 'salary': {
        const amount=n('amount'), hours=n('hours'), weeks=n('weeks');
        if (![amount,hours,weeks].every(Number.isFinite) || amount<0 || hours<=0 || hours>168 || weeks<=0 || weeks>52) return error('Enter a non-negative pay amount, 0–168 hours per week (greater than zero), and 1–52 working weeks per year.');
        const freq=v.frequency;
        const annual = freq==='hourly' ? amount*hours*weeks : freq==='weekly' ? amount*weeks : freq==='biweekly' ? amount*(weeks/2) : freq==='monthly' ? amount*12 : freq==='annual' ? amount : NaN;
        if (!Number.isFinite(annual)) return error('Choose a valid pay frequency.');
        const hourly=annual/(hours*weeks), weekly=annual/weeks, biweekly=weekly*2, monthly=annual/12;
        return ok(currency(annual), 'Estimated gross annual pay before taxes and deductions', [['Hourly equivalent',currency(hourly)],['Weekly equivalent',currency(weekly)],['Every two weeks',currency(biweekly)],['Monthly equivalent',currency(monthly)]], `Annual gross pay is estimated from the selected pay frequency, ${fmt(hours)} hours per week and ${fmt(weeks)} working weeks per year. This is not an after-tax take-home pay calculation.`, 'Annual gross pay');
      }
      case 'percent': {
        const a=n('a'), b=n('b');
        if (![a,b].every(Number.isFinite)) return error('Enter numbers in both fields.');
        if (v.mode==='change') {
          if (a===0) return error('The starting value cannot be zero when calculating percentage change.');
          const change=(b-a)/Math.abs(a)*100;
          return ok(`${fmt(change)}%`, change>0?'Increase':change<0?'Decrease':'No change', [['Starting value',fmt(a)],['Ending value',fmt(b)],['Difference',fmt(b-a)]], `(Ending value − starting value) ÷ absolute starting value × 100 = ${fmt(change)}%.`, 'Percentage change');
        }
        const result=a*b/100;
        return ok(fmt(result), `${fmt(a)}% of ${fmt(b)}`, [['Percentage',`${fmt(a)}%`],['Number',fmt(b)]], `${fmt(a)} ÷ 100 × ${fmt(b)} = ${fmt(result)}.`, 'Percentage result');
      }
      case 'units': {
        const value=n('value'), set=units[v.kind];
        if (!Number.isFinite(value) || !set) return error('Enter a valid number and choose a measurement type.');
        let result;
        if (v.kind==='temperature') {
          const c=v.from==='c'?value:v.from==='f'?(value-32)*5/9:value-273.15;
          result=v.to==='c'?c:v.to==='f'?c*9/5+32:c+273.15;
        } else {
          const from=set.find(u=>u[0]===v.from), to=set.find(u=>u[0]===v.to);
          if (!from || !to) return error('Choose valid units.');
          result=value*from[2]/to[2];
        }
        if (!Number.isFinite(result)) return error('This conversion could not be calculated.');
        const fromName=set.find(u=>u[0]===v.from)?.[1], toName=set.find(u=>u[0]===v.to)?.[1];
        return ok(fmt(result), `${fmt(value)} ${fromName} = ${fmt(result)} ${toName}`, [['From',fromName],['To',toName]], `${fmt(value)} ${fromName} converts to ${fmt(result)} ${toName}. The displayed result is rounded to four decimal places where needed.`, 'Conversion result');
      }
      case 'tip': {
        const bill=n('bill'), tip=n('tip'), people=n('people');
        if (![bill,tip,people].every(Number.isFinite) || bill<0 || tip<0 || tip>1000 || !Number.isInteger(people) || people<1 || people>1000) return error('Enter a non-negative bill, a tip from 0–1,000%, and a whole number of people from 1–1,000.');
        const tipAmount=bill*tip/100, total=bill+tipAmount, each=total/people;
        return ok(currency(each), `Each person pays · ${currency(total)} total`, [['Bill before tip',currency(bill)],['Tip amount',currency(tipAmount)],['Total bill',currency(total)],['People',String(people)]], `${currency(bill)} × ${fmt(tip)}% = ${currency(tipAmount)} tip. Total ${currency(total)} ÷ ${people} people = ${currency(each)} each.`, 'Per person');
      }
      case 'discount': {
        const price=n('price'), discount=n('discount');
        if (![price,discount].every(Number.isFinite) || price<0 || discount<0 || discount>100) return error('Enter a non-negative original price and a discount between 0% and 100%.');
        const saved=price*discount/100, final=price-saved;
        return ok(currency(final), `You save ${currency(saved)}`, [['Original price',currency(price)],['Discount',`${fmt(discount)}%`],['Money saved',currency(saved)]], `${currency(price)} − (${fmt(discount)}% × ${currency(price)}) = ${currency(final)}.`, 'Sale price');
      }
      case 'date': {
        const a=parseDate(v.date1), b=parseDate(v.date2);
        if (!a || !b) return error('Choose two valid calendar dates.');
        const days=Math.round(Math.abs(b-a)/86400000), weeks=Math.floor(days/7), rem=days%7;
        return ok(`${fmt(days)} days`, `${weeks} weeks and ${rem} days`, [['First date',dayISO(a)],['Second date',dayISO(b)],['Total days',fmt(days)]], `There are ${fmt(days)} calendar days between the selected dates. This measures the distance between dates and does not count both endpoints inclusively.`, 'Date difference');
      }
      case 'overtime': {
        const rate=n('rate'), regular=n('regularHours'), extra=n('overtimeHours'), mult=n('multiplier');
        if (![rate,regular,extra,mult].every(Number.isFinite) || rate<0 || regular<0 || extra<0 || regular+extra>168 || mult<1 || mult>5) return error('Enter a non-negative hourly rate, combined hours up to 168, and an overtime multiplier from 1 to 5.');
        const regularPay=rate*regular, overtimePay=rate*mult*extra, total=regularPay+overtimePay;
        return ok(currency(total), `Estimated gross pay for ${fmt(regular+extra)} hours`, [['Regular pay',currency(regularPay)],['Overtime rate',`${currency(rate*mult)} per hour`],['Overtime pay',currency(overtimePay)],['Total hours',fmt(regular+extra)]], `${currency(rate)} × ${fmt(regular)} regular hours + (${currency(rate)} × ${fmt(mult)} overtime multiplier × ${fmt(extra)} overtime hours) = ${currency(total)}. Actual overtime rules depend on local law and the employment agreement.`, 'Estimated gross pay');
      }
      case 'age': {
        const birth=parseDate(v.dob), asof=parseDate(v.asof);
        if (!birth || !asof) return error('Choose valid dates for date of birth and the calculation date.');
        if (asof<birth) return error('The calculation date cannot be earlier than the date of birth.');
        let years=asof.getUTCFullYear()-birth.getUTCFullYear(), months=asof.getUTCMonth()-birth.getUTCMonth(), days=asof.getUTCDate()-birth.getUTCDate();
        if (days<0) { const previousMonthDays=new Date(Date.UTC(asof.getUTCFullYear(),asof.getUTCMonth(),0)).getUTCDate(); days+=previousMonthDays; months--; }
        if (months<0) { months+=12; years--; }
        const elapsed=Math.round((asof-birth)/86400000);
        return ok(`${years} years`, `${months} months and ${days} days`, [['Date of birth',dayISO(birth)],['Age on',dayISO(asof)],['Total elapsed days',fmt(elapsed)]], `On ${dayISO(asof)}, the calculated calendar age from ${dayISO(birth)} is ${years} years, ${months} months and ${days} days.`, 'Calculated age');
      }
      case 'loan': {
        const principal=n('principal'), annualRate=n('annualRate'), years=n('termYears');
        if (![principal,annualRate,years].every(Number.isFinite) || principal<0 || annualRate<0 || annualRate>100 || years<=0 || years>50) return error('Enter a non-negative loan amount, an annual interest rate from 0% to 100%, and a term greater than 0 and up to 50 years.');
        const months=Math.round(years*12);
        if (months<1) return error('The repayment term must be at least one month.');
        const monthlyRate=annualRate/100/12;
        const payment=monthlyRate===0?principal/months:principal*monthlyRate/(1-Math.pow(1+monthlyRate,-months));
        const total=payment*months, interest=total-principal;
        return ok(currency(payment), `Estimated monthly payment · ${months} payments`, [['Loan amount',currency(principal)],['Total repaid',currency(total)],['Total interest',currency(interest)],['Repayment term',`${months} months`]], monthlyRate===0?`${currency(principal)} ÷ ${months} monthly payments = ${currency(payment)} per month, with no interest.`:`Uses a standard fixed-payment loan formula with monthly compounding and an unchanged interest rate. Fees, taxes and lender-specific charges are excluded.`, 'Monthly payment');
      }
      default: return error('This calculator is not available.');
    }
  }
  root.ClearCalcCore = { calculate, units, country, money, fmt, parseDate };
})(typeof window !== 'undefined' ? window : globalThis);
