import {populationValue} from './population-potential.js';
import {saveFile} from './save-file.js';
const XLSX_TYPE='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
// Browser-side OOXML download: no external service, macros, or formulas.
import {trackStatusLabels} from './route-track.js';
const encoder=new TextEncoder();
const xml=v=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
const col=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
const crcTable=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function zip(files){
 const chunks=[],central=[];let offset=0;const u16=(v,o,n)=>v.setUint16(o,n,true),u32=(v,o,n)=>v.setUint32(o,n,true);
 for(const [name,contents] of files){const filename=encoder.encode(name),raw=typeof contents==='string'?encoder.encode(contents):contents.raw,data=typeof contents==='string'?raw:contents.packed,method=typeof contents==='string'?0:8,crc=crc32(raw),local=new Uint8Array(30+filename.length),v=new DataView(local.buffer);u32(v,0,0x04034b50);u16(v,4,20);u16(v,6,0x800);u16(v,8,method);u16(v,12,33);u32(v,14,crc);u32(v,18,data.length);u32(v,22,raw.length);u16(v,26,filename.length);local.set(filename,30);chunks.push(local,data);
  const c=new Uint8Array(46+filename.length),cv=new DataView(c.buffer);u32(cv,0,0x02014b50);u16(cv,4,20);u16(cv,6,20);u16(cv,8,0x800);u16(cv,10,method);u16(cv,14,33);u32(cv,16,crc);u32(cv,20,data.length);u32(cv,24,raw.length);u16(cv,28,filename.length);u32(cv,42,offset);c.set(filename,46);central.push(c);offset+=local.length+data.length;
 }
 const centralSize=central.reduce((n,c)=>n+c.length,0),end=new Uint8Array(22),ev=new DataView(end.buffer);u32(ev,0,0x06054b50);u16(ev,8,files.length);u16(ev,10,files.length);u32(ev,12,centralSize);u32(ev,16,offset);const result=new Uint8Array(offset+centralSize+22);let cursor=0;for(const part of [...chunks,...central,end]){result.set(part,cursor);cursor+=part.length}return result;
}
const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="4"><font><sz val="11"/><color rgb="FF243C35"/><name val="Calibri"/></font><font><b/><sz val="18"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF64756D"/><name val="Calibri"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF256A53"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF1DE"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDF6EF"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="0" borderId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="2" borderId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="3" borderId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="4" borderId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
export function buildRouteWorkbook(analysis,context){
 const header=['№','Місто відправлення','Країна відправлення','Місто прибуття','Країна прибуття','Статус продажу','Підстава статусу','Тарифи в джерелі','Посилання на тарифи','Тип схеми','Проміжні міста','Напрямок рейсу','Тип можливості'];
 const journey={both:'Обидва напрями рейсу',outbound:'Україна → Європа',inbound:'Європа → Україна'}[context.journey];
 const notes=['Маршрут: '+context.from+' → '+context.to+' · '+context.routeName,'Знімок тарифів: '+context.updated+' · Напрямок рейсу: '+journey,'Усі пари наведені лише вперед за порядком міст вибраної схеми. Зворотні напрямки не включено.','Відсутність тарифу не підтверджує відсутність зупинки. У можливостях є також пари однієї країни.',context.geometryStatus==='missing'?'Послідовність зупинок у довіднику відсутня. У файлі лише вибрана пара; проміжні зв’язки не вигадано.':context.approximate?'Схема за поєднаними ділянками довідника. '+context.approximationNote:'Схема за послідовністю зупинок довідника. Наявність місць та фактичні зупинки не перевіряються.'];
 const sheets=[{name:'Усі зв’язки',title:'Усі зв’язки вибраного маршруту',data:analysis.pairs},{name:'Можливості',title:'Усі пари без підтвердженого продажу',data:analysis.opportunities}];
 const strings=[],stringIds=new Map();
 function shared(value){value=String(value??'');if(!stringIds.has(value)){stringIds.set(value,strings.length);strings.push(value);}return stringIds.get(value);}
 function cell(value,index,row,style){const ref=col(index)+row;return typeof value==='number'?'<c r="'+ref+'" s="'+style+'"><v>'+value+'</v></c>':'<c r="'+ref+'" s="'+style+'" t="s"><v>'+shared(value)+'</v></c>'}
 function sheetXml(sheet){let body='<row r="1" ht="34" customHeight="1">'+cell(sheet.title,0,1,1)+'</row>';notes.forEach((n,i)=>{body+='<row r="'+(i+2)+'" ht="30" customHeight="1">'+cell(n,0,i+2,2)+'</row>'});body+='<row r="7" ht="34" customHeight="1">'+header.map((h,i)=>cell(h,i,7,3)).join('')+'</row>';
  sheet.data.forEach((p,i)=>{const r=i+8,values=[i+1,p.fromName,p.fromCountry,p.toName,p.toCountry,p.status,p.reason,p.price,p.sources.join('\n'),context.geometryStatus==='missing'?'Послідовність відсутня':context.approximate?'Поєднані ділянки довідника':'За довідником',context.gpsTrack?(p.toOrder-p.fromOrder>1?'№ '+(p.fromOrder+1)+'–'+(p.toOrder-1)+' · лист «GPS-міста»':'Без проміжних міст'):p.intermediate,journey,p.opportunityKind||'Є в маршруті довідника · продаж не відкритий'],style=p.open?6:p.crossBorder?5:4;body+='<row r="'+r+'" ht="'+Math.max(58,Math.min(300,p.sources.length*30))+'" customHeight="1">'+values.map((v,i)=>cell(v,i,r,style)).join('')+'</row>'});
  const last=Math.max(7,sheet.data.length+7),widths=[6,23,20,23,20,34,60,28,72,26,80,27,48];return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:M'+last+'"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane xSplit="2" ySplit="7" topLeftCell="C8" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+body+'</sheetData><autoFilter ref="A7:M'+last+'"/><mergeCells count="6">'+Array.from({length:6},(_,i)=>'<mergeCell ref="A'+(i+1)+':M'+(i+1)+'"/>').join('')+'</mergeCells><pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>';
 }
 const files=[['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],['_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>'+sheets.map((s,i)=>'<sheet name="'+xml(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'],['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="styles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],['xl/styles.xml',styles],...sheets.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',sheetXml(s)])];
 files.push(['xl/sharedStrings.xml','<?xml version="1.0" encoding="UTF-8"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" uniqueCount="'+strings.length+'">'+strings.map(v=>'<si><t xml:space="preserve">'+xml(v)+'</t></si>').join('')+'</sst>']);
 files[0][1]=files[0][1].replace('</Types>','<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>');
 files[3][1]=files[3][1].replace('</Relationships>','<Relationship Id="strings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>');
 return zip(files);
}
export async function downloadRouteWorkbook(analysis,context){let bytes=analysis.gpsCities?.length&&context.gpsTrack?buildCombinedWorkbook(analysis,context):buildRouteWorkbook(analysis,context);bytes=await compressWorkbook(bytes);await saveFile('KLR-'+context.from+'-'+context.to+'-зв’язки.xlsx',bytes,XLSX_TYPE);return bytes.length}

export function buildTrackWorkbook(rows,track,updated){
 const countries={PT:'Португалія',ES:'Іспанія',FR:'Франція',DE:'Німеччина',PL:'Польща',UA:'Україна',CZ:'Чехія',AT:'Австрія',CH:'Швейцарія',IT:'Італія',HU:'Угорщина',SI:'Словенія',HR:'Хорватія',SK:'Словаччина'};
 const ordered=[...rows].sort((a,b)=>a.order-b.order);
 const sheets=[{name:'Усі міста',data:ordered},{name:'Потенційні точки',data:ordered.filter(c=>c.status==='potential')}];
 const cell=(value,index,row,style)=>typeof value==='number'?`<c r="${col(index)}${row}" s="${style}"><v>${value}</v></c>`:`<c r="${col(index)}${row}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
 function sheetXml(sheet){
  const notes=[track.name+' · '+sheet.name+' · '+sheet.data.length+' міст і містечок','Напрямок: '+track.from+' → '+track.to+' · Знімок тарифів: '+updated,'Зелений — відкрито з вибраного міста на вибраному маршруті; червоний — потенційні точки для перевірки відкриття. Наявність місць і посадка не перевіряються.',track.source.geometryNote||track.source.notes];
  let body=notes.map((note,i)=>`<row r="${i+1}" ht="${i===0?34:32}" customHeight="1">${cell(note,0,i+1,i===0?1:2)}</row>`).join('');
  body+='<row r="5" ht="30" customHeight="1">'+['№ за маршрутом','Місто','Країна','Статус продажу','Населення, осіб','Джерело населення'].map((v,i)=>cell(v,i,5,3)).join('')+'</row>';
  sheet.data.forEach((city,i)=>{const r=i+6,style=city.status==='open'?6:city.status==='potential'?5:4;body+=`<row r="${r}" ht="32" customHeight="1">`+[city.order,city.name,countries[city.code]||city.code,trackStatusLabels[city.status],populationValue(city)??'',city.populationEvidence?city.populationEvidence.source+'&range='+city.populationEvidence.sourceCell:''].map((v,j)=>cell(v,j,r,style)).join('')+'</row>';});
  const last=sheet.data.length+5;
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:F'+last+'"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="5" topLeftCell="A6" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+[19,36,20,68,22,80].map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')+'</cols><sheetData>'+body+'</sheetData><autoFilter ref="A5:F'+last+'"/><mergeCells count="4">'+[1,2,3,4].map(r=>`<mergeCell ref="A${r}:F${r}"/>`).join('')+'</mergeCells></worksheet>';
 }
 const base='http://schemas.openxmlformats.org/';
 const files=[
  ['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="${base}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`+sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>'],
  ['_rels/.rels',`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${base}package/2006/relationships"><Relationship Id="rId1" Type="${base}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="${base}spreadsheetml/2006/main" xmlns:r="${base}officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>`+sheets.map((s,i)=>`<sheet name="${xml(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${base}package/2006/relationships">`+sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${base}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+`<Relationship Id="styles" Type="${base}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
  ['xl/styles.xml',styles.replace('FFFFF1DE','FFFFE8E8')],
  ...sheets.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',sheetXml(s)])
 ];
 return zip(files);
}
export async function downloadTrackWorkbook(rows,track,updated){
 const bytes=buildTrackWorkbook(rows,track,updated);
 await saveFile('KLR-'+track.from+'-'+track.to+'-міста.xlsx',bytes,XLSX_TYPE);
}

// Both inputs are generated above as stored OOXML ZIPs; never parse user files here.
function ownWorkbookFiles(bytes){
 const files=new Map(),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),decode=new TextDecoder();let offset=0;
 while(view.getUint32(offset,true)===0x04034b50){
  if(view.getUint16(offset+8,true)!==0)throw Error('Unexpected workbook compression');
  const size=view.getUint32(offset+18,true),nameLength=view.getUint16(offset+26,true),extraLength=view.getUint16(offset+28,true),dataStart=offset+30+nameLength+extraLength;
  files.set(decode.decode(bytes.subarray(offset+30,offset+30+nameLength)),decode.decode(bytes.subarray(dataStart,dataStart+size)));offset=dataStart+size;
 }return files;
}
export function buildCombinedWorkbook(analysis,context){
 const files=ownWorkbookFiles(buildRouteWorkbook(analysis,context));
 const listed=new Set(analysis.catalogueIds||[]),origin=analysis.stopIds[0],originPairs=new Map(analysis.pairs.filter(p=>p.from===origin).map(p=>[p.to,p]));
 const rows=analysis.stopIds.map((id,i)=>({...analysis.cities[id],order:i+1,routeListed:listed.has(id),status:id===origin||originPairs.get(id)?.open?'open':originPairs.get(id)?.code==='domestic'?'excluded':'potential'}));
 const gps=ownWorkbookFiles(buildTrackWorkbook(rows,context.gpsTrack,context.updated));
 const namespace='http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet';
 let book=files.get('xl/workbook.xml'),rels=files.get('xl/_rels/workbook.xml.rels'),types=files.get('[Content_Types].xml');
 ['GPS-міста','GPS-не заведені'].forEach((name,i)=>{
  const id=i+3;files.set('xl/worksheets/sheet'+id+'.xml',gps.get('xl/worksheets/sheet'+(i+1)+'.xml'));
  book=book.replace('</sheets>',`<sheet name="${xml(name)}" sheetId="${id}" r:id="rId${id}"/></sheets>`);
  rels=rels.replace('</Relationships>',`<Relationship Id="rId${id}" Type="${namespace}" Target="worksheets/sheet${id}.xml"/></Relationships>`);
  types=types.replace('</Types>',`<Override PartName="/xl/worksheets/sheet${id}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`);
 });
 files.set('xl/workbook.xml',book);files.set('xl/_rels/workbook.xml.rels',rels);files.set('[Content_Types].xml',types);
 return zip([...files]);
}

export async function compressWorkbook(bytes){
 if(typeof CompressionStream==='undefined')return bytes;
 let supported;try{supported=new CompressionStream('deflate-raw')}catch{return bytes;}
 const entries=ownWorkbookFiles(bytes),files=[];
 for(const [name,contents] of entries){const raw=encoder.encode(contents),stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw')),packed=new Uint8Array(await new Response(stream).arrayBuffer());files.push([name,{raw,packed}]);}
 return zip(files);
}
