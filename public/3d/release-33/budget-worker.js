import {optimizeBudget} from './budget-pro.js';
self.onmessage=({data})=>{
 try{
  const result=optimizeBudget(data.state,{onProgress:progress=>self.postMessage({progress})});
  self.postMessage({result});
 }catch(e){self.postMessage({error:e.message||String(e)})}
};
