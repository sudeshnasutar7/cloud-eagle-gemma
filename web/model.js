let pipe; self.onmessage=async({data:{goal,events}})=>{let ai='',statusText='';const update=t=>{statusText=t;postMessage({progress:t})}; try{
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.2.0');
 env.allowLocalModels=false;env.backends.onnx.wasm.numThreads=1;
 pipe??=await pipeline('text-generation','onnx-community/gemma-3-270m-it-ONNX',{dtype:'fp16',device:'wasm',use_external_data_format:true,progress_callback:e=>{if(e.status==='progress')update('Loading '+e.file+' · '+Math.round(e.progress)+'%')}});
 update('Drafting Python on this device…');
 const out=await pipe([{role:'user',content:'Write a short Python function using only these read-only Calendly APIs: GET /users/me, GET /organization_memberships'+(events?', GET /scheduled_events':'')+'. Use an existing get(path) helper. No tokens. Task: '+goal}],{max_new_tokens:100,do_sample:false,return_full_text:false});
 let v=out[0].generated_text;ai=typeof v==='string'?v:v.at(-1).content;if(!ai)throw Error();update('Gemma draft · Review required. Never executed.');
 }catch(e){console.error(String(e));update('Gemma could not run here. Try a desktop browser with access to Hugging Face and jsDelivr, or continue with the sample.')}
postMessage({ai,statusText})}
