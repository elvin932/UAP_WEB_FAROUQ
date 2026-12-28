import {API_BASE_URL, STORAGE_KEYS} from '../config.js';

async function request(method, path, body, options = {}) {
    const url = new URL(API_BASE_URL + path);
    Object.entries(options.params || {}).forEach(([key,value]) => url.searchParams.set(key,value));
    const headers = {Accept:'application/json'};
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if(token) headers.Authorization = 'Bearer ' + token;
    if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    let response;
    try {
        response = await fetch(url, {method,headers, body:body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body)});
    } catch {
        throw {request:true,message:'Tidak dapat terhubung ke server API.'};
    }
    const data = await response.json().catch(()=>({message:'Respons server bukan JSON.'}));
    if (!response.ok) throw {response:{status:response.status,data}};
    return {data};
}
export function parseApiError(error) {
    const status=error.response?.status || 0;
    const data=error.response?.data || {};
    return {status,message:data.message || error.message || 'Request gagal.',errors:data.errors || {}};
}
export default {
    get:(path,options)=>request('GET',path,undefined,options),
    post:(path,body,options)=>request('POST',path,body,options),
    patch:(path,body,options)=>request('PATCH',path,body,options),
    delete:(path)=>request('DELETE',path),
};
