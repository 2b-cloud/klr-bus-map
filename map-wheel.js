// Leave browser zoom (Ctrl/trackpad pinch, or Meta) to its native handler.
export function handleMapWheel(event,zoom,{inside=.85,outside=1.18}={}){
 if(event.ctrlKey||event.metaKey||!event.deltaY)return;
 event.preventDefault();zoom(event.deltaY<0?inside:outside);
}
