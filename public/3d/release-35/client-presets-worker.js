import {comparePresets,configureClientPreset} from './client-flow.js';
self.onmessage=e=>{try{self.postMessage({id:e.data.id,results:comparePresets(e.data.state,configureClientPreset)})}catch(err){self.postMessage({id:e.data.id,error:String(err.message||err)})}};
