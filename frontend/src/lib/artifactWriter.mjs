// All writes for a record share one revision chain. Conflicts require an explicit reload.
export function createArtifactWriter(update) {
  const records=new Map();
  const fresh=record=>({record,tail:Promise.resolve(),failed:false,pending:0,error:null});
  function write(record,patch,{retry=false}={}) {
    if(!records.has(record._id))records.set(record._id,fresh(record));
    const state=records.get(record._id);
    if(retry && state.failed && state.error?.status!==409)state.failed=false;
    state.pending++;
    const operation=state.tail.then(async()=>{
      if(state.failed)throw Object.assign(new Error(state.error?.status===409 ? 'This item changed elsewhere. Download your edits, then load the saved version before editing again.' : 'An earlier save failed. Retry saving your edits.'),{status:state.error?.status});
      try {
        const response=await update(record._id,{title:patch.title ?? state.record.title,content:patch.content ?? state.record.content,revision:state.record.revision});
        state.record=response.data.data;return state.record;
      } catch(error){state.failed=true;state.error=error;throw error;}
    }).finally(()=>{state.pending--;});
    state.tail=operation.catch(()=>{});return operation;
  }
  write.flush=id=>records.get(id)?.tail || Promise.resolve();
  write.reset=record=>{
    if(records.get(record._id)?.pending)throw new Error('Wait for the current save to finish before reloading.');
    records.set(record._id,fresh(record));
  };
  return write;
}
