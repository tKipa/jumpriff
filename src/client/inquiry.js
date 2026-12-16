export function offline(){
 const form=document.querySelector('#inquiry'),status=form.querySelector('[role=status]')
 const copy=document.querySelector('#copyDraft')
 const content=()=>{
  const data=new FormData(form)
  return ['jumpriff',form.elements.topic.selectedOptions[0].textContent,'',data.get('name'),data.get('position')+' · '+data.get('company'),data.get('country'),data.get('email'),'',data.get('message')].join('\n')
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([content()],{type:'text/plain;charset=utf-8'}))
  a.download='jumpriff-Inquiry.txt';document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  status.textContent='Draft prepared for download. Nothing was sent.'
 }
 copy.onclick=async()=>{
  if(!form.reportValidity())return
  const text=content()
  try{await navigator.clipboard.writeText(text);status.textContent='Draft copied. Nothing was sent.'}
  catch{
   const box=document.createElement('textarea')
   box.value=text;box.readOnly=true;box.rows=8;box.setAttribute('aria-label','Your draft')
   status.textContent='Select and copy the draft below.'
   status.append(box);box.focus();box.select()
  }
 }
 form.querySelectorAll('button').forEach(b=>b.disabled=false)
}
