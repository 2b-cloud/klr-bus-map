// Готелі TPG в Італії: каталог agent.tpg.ua/ua/hotels, фільтр «Тільки готелі в наявності», 35 сторінок; дані передав Олег Бурий 09.12.2026.
export const HOTELS_SOURCE='TPG · agent.tpg.ua/ua/hotels · Італія, Іспанія, Португалія · «Тільки готелі в наявності» · 09.12.2026';
export const hotelPlaces=[
 {name:'Рим',group:'Міста',count:61,lat:41.9028,lon:12.4964,note:'центр, Терміні, Треві, Ватикан, Навона, Спанья, Пантеон'},
 {name:'Флоренція',group:'Міста',count:19,lat:43.7696,lon:11.2558},
 {name:'Венеція',match:'Венеція (Местре)',group:'Міста',count:17,lat:45.4408,lon:12.3155},
 {name:'Неаполь',group:'Міста',count:11,lat:40.8518,lon:14.2681},
 {name:'Мілан',group:'Міста',count:9,lat:45.4642,lon:9.19},
 {name:'Турин',group:'Міста',count:6,lat:45.0703,lon:7.6869},
 {name:'Ріміні',group:'Море',count:73,lat:44.0678,lon:12.5695,note:'Марина Центр 22, Ріміні 9, Рівазурра 8, Торре Педрера 7, Мірамаре 7, Белларіва 5, Вісербелла 4, Марібелло 4, Вісерба 3, Рівабелла 2, Сан-Джуліано 2'},
 {name:'Каттоліка',group:'Море',count:7,lat:43.9636,lon:12.7386},
 {name:'Річчоне',matches:['Річоне','Річчоне'],group:'Море',count:4,lat:43.9993,lon:12.6553},
 {name:'Мілано Маріттіма',group:'Море',count:3,lat:44.2789,lon:12.3517},
 {name:'Белларія-Іджеа-Маріна',group:'Море',count:3,lat:44.1428,lon:12.4706},
 {name:'Чезенатіко',group:'Море',count:1,lat:44.1997,lon:12.395},
 {name:'Пезаро',group:'Море',count:1,lat:43.9098,lon:12.9131},
 {name:'Єзоло / Бібіоне',group:'Море',count:9,lat:45.5086,lon:12.6447,note:'Лідо-ді-Єзоло та Бібіоне разом'},
 {name:'Джардіні-Наксос',group:'Море',count:19,lat:37.8275,lon:15.2706,region:'Сицилія'},
 {name:'Летоянні',group:'Море',count:10,lat:37.8869,lon:15.3197,region:'Сицилія'},
 {name:'Чефалу',group:'Море',count:9,lat:38.0389,lon:14.0225,region:'Сицилія'},
 {name:'Сіракузи',group:'Море',count:8,lat:37.0755,lon:15.2866,region:'Сицилія'},
 {name:'Палермо',group:'Море',count:8,lat:38.1157,lon:13.3615,region:'Сицилія'},
 {name:'Таорміна',group:'Море',count:8,lat:37.8516,lon:15.2853,region:'Сицилія'},
 {name:'Катанія',group:'Море',count:6,lat:37.5079,lon:15.083,region:'Сицилія'},
 {name:'Рагуза',group:'Море',count:6,lat:36.9269,lon:14.7255,region:'Сицилія',note:'Рагуза й Марина-ді-Рагуза'},
 {name:'Трапані',group:'Море',count:5,lat:38.0176,lon:12.5365,region:'Сицилія'},
 {name:'Агрідженто',group:'Море',count:5,lat:37.3111,lon:13.5765,region:'Сицилія'},
 {name:'Марсала',group:'Море',count:4,lat:37.7987,lon:12.4372,region:'Сицилія'},
 {name:'Монделло',group:'Море',count:3,lat:38.2,lon:13.3264,region:'Сицилія'},
 {name:'Мессіна',group:'Море',count:2,lat:38.1938,lon:15.554,region:'Сицилія'},
 {name:'Ачиреале',group:'Море',count:2,lat:37.6125,lon:15.1656,region:'Сицилія'},
 {name:'Кампофеліче-ді-Рочелла',group:'Море',count:2,lat:37.9969,lon:13.875,region:'Сицилія'},
 {name:'Барі',group:'Море',count:3,lat:41.1171,lon:16.8719,region:'Апулія'},
 {name:'Лечче',group:'Море',count:2,lat:40.3515,lon:18.175,region:'Апулія'},
 {name:'Манфредонія',group:'Море',count:1,lat:41.6286,lon:15.9178,region:'Апулія'},
 {name:'Галліполі',group:'Море',count:1,lat:40.0556,lon:17.9925,region:'Апулія'},
 {name:'Альберобелло',group:'Море',count:1,lat:40.7847,lon:17.2378,region:'Апулія'},
 {name:'Сорренто',group:'Море',count:3,lat:40.6263,lon:14.3758,region:'Кампанія'},
 {name:'Салерно',group:'Море',count:1,lat:40.6824,lon:14.7681,region:'Кампанія'},
 {name:'Іскья',group:'Море',count:3,lat:40.7381,lon:13.8592,note:'Форіо'},
 {name:'Гаета',group:'Море',count:2,lat:41.2131,lon:13.5711},
 {name:'Мадонна-ді-Кампільйо',group:'Гори',count:12,lat:46.229,lon:10.8263,note:'разом із Пінцоло'},
 {name:'Валь-ді-Фасса',group:'Гори',count:9,lat:46.43,lon:11.69,note:'Кампітелло, Віго, Моена, Поцца'},
 {name:'Лівіньо',group:'Гори',count:9,lat:46.5383,lon:10.1356},
 {name:'Кортіна-д’Ампеццо',group:'Гори',count:7,lat:46.5405,lon:12.1357},
 {name:'Борміо',group:'Гори',count:6,lat:46.4669,lon:10.3708},
 {name:'Валь-Гардена',group:'Гори',count:6,lat:46.565,lon:11.72,note:'Сельва, Ортізеї'},
 {name:'Сестрієре',group:'Гори',count:2,lat:44.9583,lon:6.8792},
 // Іспанія: той самий каталог TPG, «Тільки готелі в наявності», 332 готелі; дані передав Олег Бурий 09.12.2026.
 {name:'Льорет-де-Мар',country:'ES',group:'Море',count:27,lat:41.6996,lon:2.8457,region:'Коста-Брава'},
 {name:'Тосса-де-Мар / Бланес',country:'ES',group:'Море',count:17,lat:41.7197,lon:2.9317,region:'Коста-Брава',note:'Тосса-де-Мар і Бланес разом, розподіл у TPG не вказано'},
 {name:'Салоу',country:'ES',group:'Море',count:23,lat:41.0773,lon:1.1416,region:'Коста-Дорада'},
 {name:'Камбрільс / Ла-Пінеда',country:'ES',group:'Море',count:18,lat:41.0669,lon:1.0597,region:'Коста-Дорада',note:'Камбрільс і Ла-Пінеда разом'},
 {name:'Санта-Сусанна / Калелья',country:'ES',group:'Море',count:28,lat:41.6139,lon:2.6547,region:'Маресме',note:'Санта-Сусанна і Калелья разом'},
 {name:'Марбелья / Естепона / Малага',matches:['Малага'],country:'ES',group:'Море',count:14,lat:36.5101,lon:-4.8825,region:'Коста-дель-Соль',note:'Марбелья, Естепона й Малага разом; Малага — зупинка KLR'},
 {name:'Бенідорм',country:'ES',group:'Море',count:8,lat:38.5382,lon:-0.131,region:'Коста-Бланка'},
 {name:'Калп / Аліканте / Торрев’єха',matches:['Калп','Аліканте','Торревєха'],country:'ES',group:'Море',count:6,lat:38.3452,lon:-0.481,region:'Коста-Бланка',note:'Калп, Аліканте й Торрев’єха разом; усі три — зупинки лінії «Малага»'},
 {name:'Барселона',country:'ES',group:'Міста',count:12,lat:41.3874,lon:2.1686},
 {name:'Тенеріфе',dlat:33.8,dlon:-13.1,country:'ES',group:'Острови',count:90,lat:28.2916,lon:-16.6291,region:'Канари'},
 {name:'Майорка',country:'ES',group:'Острови',count:50,lat:39.6953,lon:3.0176,region:'Балеари'},
 {name:'Гран-Канарія',dlat:33.2,dlon:-12.0,country:'ES',group:'Острови',count:25,lat:27.9202,lon:-15.5474,region:'Канари'},
 {name:'Фуертевентура',dlat:33.7,dlon:-10.6,country:'ES',group:'Острови',count:8,lat:28.3587,lon:-14.0537,region:'Канари'},
 {name:'Лансароте',dlat:34.4,dlon:-10.0,country:'ES',group:'Острови',count:6,lat:29.0469,lon:-13.59,region:'Канари'},
 // Португалія: той самий каталог TPG, «Тільки готелі в наявності», 28 готелів; дані передав Олег Бурий 09.12.2026.
 {name:'Порту',country:'PT',group:'Міста',count:4,lat:41.1579,lon:-8.6291},
 {name:'Лісабон',country:'PT',group:'Міста',count:1,lat:38.7223,lon:-9.1393},
 {name:'Алентежу',country:'PT',group:'Міста',count:4,lat:38.5714,lon:-7.9135,note:'Евора, Бежа'},
 {name:'Алгарве',country:'PT',group:'Море',count:9,lat:37.0889,lon:-8.2503,note:'Албуфейра, Віламура, Портімао, Лагуш'},
 {name:'Мадейра',dlat:35.7,dlon:-12.4,country:'PT',group:'Острови',count:10,lat:32.6669,lon:-16.9241,note:'Фуншал 8'},
];
const BED='M7 13c1.66 0 3-1.34 3-3S8.66 7 7 7s-3 1.34-3 3 1.34 3 3 3zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9c0-2.21-1.79-4-4-4z';
const COLORS={'Міста':'#6d28d9','Море':'#6d28d9','Гори':'#6d28d9','Острови':'#6d28d9'}; // усі готелі одним фіолетовим
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function drawHotelMarkers(svg,project,scale,places,onSelect){
 if(!svg)return;let layer=svg.querySelector('[data-hotel-layer]');
 if(!layer){layer=svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg','g');layer.setAttribute('data-hotel-layer','');svg.append(layer);}
 if(!places){layer.innerHTML='';return;}
 layer.innerHTML=places.map((p,i)=>{const[x,y]=project({...p,lat:p.dlat??p.lat,lon:p.dlon??p.lon}),color=p.sale?'#15803d':'#6d28d9',sale=p.cityId!=null?(p.sale?'є продаж з України (KLR)':'місто є в мережі KLR, продажу з України немає'):'немає зупинки KLR';
  const title=`${p.name}${p.region?' ('+p.region+')':''}${p.dlat!=null?' · позиція на карті умовна (реально карта далі на захід)':''} · готелів TPG у наявності: ${p.count}${p.note?' · '+p.note:''} · ${sale}`;
  return `<g class="hotel-marker${p.sale?' hotel-on-network':''}" data-hotel="${i}" role="${p.cityId!=null?'button':'img'}" tabindex="${p.cityId!=null?0:-1}" aria-label="${esc(title)}"><title>${esc(title)}</title><g transform="translate(${x-8*scale},${y-8*scale}) scale(${scale})"><rect x="-1" y="-1" width="18" height="18" rx="4" fill="${color}" stroke="white" stroke-width="1.4"/><path d="${BED}" transform="translate(1,1.5) scale(0.6)" fill="white"/></g><text x="${x+11*scale}" y="${y+4*scale}" class="hotel-name" style="font-size:${11*scale}px;stroke-width:${3*scale}px;fill:${color}">${esc(p.name)} · ${p.count}</text></g>`;}).join('');
 layer.querySelectorAll('[data-hotel]').forEach(g=>{const p=places[+g.dataset.hotel];if(p.cityId==null)return;g.onpointerdown=e=>e.stopPropagation();g.onclick=e=>{e.stopPropagation();onSelect&&onSelect(p.cityId);};});
}
