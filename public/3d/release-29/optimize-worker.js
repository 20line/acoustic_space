import {optimize} from './model.js';
import {optimizeJoint} from './auto-design.js';
self.onmessage=({data})=>{try{self.postMessage({id:data.id,result:data.joint?optimizeJoint(data.state):optimize(data.state)});}catch(e){self.postMessage({id:data.id,error:e.message||'Ошибка поиска'});}};
