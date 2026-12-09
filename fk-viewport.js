export const europeanPoint=([lon,lat])=>lon>=-12&&lon<=42&&lat>=34&&lat<=72;
export function zoomBox(box,factor){const width=Math.min(20000,Math.max(60,box[2]*factor)),ratio=width/box[2];return[box[0]+box[2]*(1-ratio)/2,box[1]+box[3]*(1-ratio)/2,width,box[3]*ratio];}
export function resizeBox(box,width,height){if(!width||!height)return box;const h=box[2]*height/width;return[box[0],box[1]+(box[3]-h)/2,box[2],h];}
export function strategyWheel(event,zoom){if(!event.deltaY)return;event.preventDefault();zoom(event.deltaY<0?.85:1.18);}
