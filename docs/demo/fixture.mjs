// Public, fictional content. Never copy a private workspace or backup here.
// IDs are stable; date strings are YYYY-MM-DD. Canvas nodes refer to entry IDs.
export const anchor='2026-04-15';
export const categories={
 project:{color:'#00dc64',en:'Project',fa:'پروژه'}, learn:{color:'#77b3ff',en:'Learning',fa:'یادگیری'}, personal:{color:'#d99aff',en:'Personal',fa:'شخصی'}
};
export const entries=[
 {id:'seed',day:'2026-04-04',kind:'note',cat:'project',title:{en:'Community garden brief',fa:'طرح باغ محله'},body:{en:'## The idea\nTurn an empty rooftop into an accessible herb garden.\n\n- Choose native plants\n- Reuse water where permitted\n- Invite neighbors to vote on the layout',fa:'## ایده\nیک پشت‌بام خالی را به باغچه‌ای در دسترس برای گیاهان معطر تبدیل کنیم.\n\n- انتخاب گیاهان بومی\n- بازاستفاده از آب در صورت مجاز بودن\n- دعوت از همسایه‌ها برای رأی دادن به چیدمان'}},
 {id:'water',day:'2026-04-08',kind:'task',cat:'project',status:'done',title:{en:'Sketch the watering plan',fa:'ترسیم برنامهٔ آبیاری'},body:{en:'Compare drip irrigation and a hand-watering rota.',fa:'آبیاری قطره‌ای و نوبت‌بندی آبیاری دستی را مقایسه کن.'}},
 {id:'notes',day:'2026-04-15',kind:'note',cat:'learn',title:{en:'Notes from the seed workshop',fa:'یادداشت‌های کارگاه بذر'},body:{en:'## Seed starting\nLabel each tray with its plant and sowing date. Keep the soil damp, not wet.\n\n## Next time\nBring a thermometer and try a germination log.',fa:'## کاشت بذر\nروی هر سینی نام گیاه و تاریخ کاشت را بنویس. خاک باید مرطوب باشد، نه خیس.\n\n## جلسهٔ بعد\nدماسنج بیاور و جوانه‌زنی را ثبت کن.'}},
 {id:'route',day:'2026-04-15',kind:'task',cat:'personal',status:'done',title:{en:'Walk the river loop',fa:'پیاده‌روی کنار رودخانه'},body:{en:'A short walk to clear my head before the garden meeting.',fa:'پیاده‌روی کوتاه پیش از جلسهٔ باغ محله.'}},
 {id:'visit',day:'2026-04-18',kind:'task',cat:'project',status:'pending',title:{en:'Visit the plant nursery',fa:'بازدید از نهالستان'},body:{en:'Ask about sun exposure and the best local varieties.',fa:'دربارهٔ نور مورد نیاز و گونه‌های مناسب منطقه بپرس.'}},
 {id:'check',day:'2026-04-22',kind:'note',cat:'project',title:{en:'Volunteer day checklist',fa:'چک‌لیست روز داوطلبی'},body:{en:'## Bring\n- Gloves\n- Labels and pencils\n- A reusable water bottle',fa:'## وسایل لازم\n- دستکش\n- برچسب و مداد\n- بطری آب چندبارمصرف'}},
 {id:'may',day:'2026-05-07',kind:'task',cat:'learn',status:'done',title:{en:'Review garden observations',fa:'مرور مشاهده‌های باغ'},body:{en:'Compare this month’s observations with the workshop notes.',fa:'مشاهده‌های این ماه را با یادداشت‌های کارگاه مقایسه کن.'}},
 {id:'archived',day:'2026-03-19',kind:'note',cat:'project',archive:true,title:{en:'First rooftop layout',fa:'اولین چیدمان پشت‌بام'},body:{en:'An archived early draft. The plan moved to smaller containers after the accessibility review.',fa:'پیش‌نویس اولیهٔ آرشیوشده. پس از بررسی دسترسی، گلدان‌های کوچک‌تر جایگزین شدند.'}}
];
export const boards=[
 {id:'garden',title:{en:'Rooftop garden',fa:'باغ پشت‌بام'},description:{en:'Follow connections between documents in the sample project.',fa:'ارتباط بین سندهای پروژهٔ نمونه را دنبال کن.'},nodes:[{id:'seed',x:10,y:15},{id:'notes',x:64,y:29},{id:'check',x:35,y:69}],edges:[['seed','notes'],['notes','check'],['seed','check']]}
];