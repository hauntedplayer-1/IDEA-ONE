let queued = Promise.resolve();
export function confirmAction(message) {
 const ask = () => new Promise(resolve => {
  const previous = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'confirmation-dialog';
  dialog.setAttribute('aria-labelledby', 'confirmation-title');
  const title = document.createElement('h2'); title.id = 'confirmation-title'; title.textContent = 'Before you leave this change';
  const copy = document.createElement('p'); copy.textContent = message;
  const actions = document.createElement('div'); actions.className = 'confirmation-actions';
  const stay = document.createElement('button'); stay.className = 'btn btn-primary'; stay.textContent = 'Keep editing';
  const proceed = document.createElement('button'); proceed.className = 'btn btn-ghost'; proceed.textContent = 'Continue anyway';
  const finish = answer => { dialog.close(); dialog.remove(); if(previous?.isConnected)previous.focus(); resolve(answer); };
  stay.onclick=()=>finish(false); proceed.onclick=()=>finish(true);
  dialog.oncancel=event=>{event.preventDefault();finish(false);};
  actions.append(stay,proceed);dialog.append(title,copy,actions);document.body.append(dialog);dialog.showModal();stay.focus();
 });
 const result=queued.then(ask);queued=result.catch(()=>false);return result;
}
