// Artifact adapter: saves files through the `downloads` capability inside the artifact sandbox.
// Outside it (local server / static hosting) falls back to the original <a download> behaviour.
export async function saveFile(filename,data,type){
 const d=window.claude?.use?await window.claude.use('downloads'):null;
 if(d){await d.save({filename,data});return}
 const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
