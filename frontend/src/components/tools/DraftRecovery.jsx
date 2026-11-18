import { confirmAction } from '../../lib/confirmAction';
export default function DraftRecovery({artifact,content,getContent,onReload}) {
  if(!artifact)return null;
  const download=()=>{
    const value={kind:artifact.kind,title:artifact.title,revision:artifact.revision,content:getContent?getContent():content};
    const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='idea-one-draft.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  return <div className="draft-recovery"><button className="btn btn-ghost" onClick={download}>Download edits</button><button className="btn btn-ghost" onClick={async ()=>{if(await confirmAction('Load the saved version and discard your local edits? Download your edits first if you need them.'))onReload();}}>Load saved version</button></div>;
}
