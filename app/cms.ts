import {createClient} from '@supabase/supabase-js';
import {company,copy,projects} from './content';
export type TourStop={title:string;titleAr:string;text:string;textAr:string;image:string};
export const initial={company,copy,projects,logo:'',heroImage:'',stats:['2006','100+','30+'],showProjects:true,tour:[] as TourStop[]};
export type Site=typeof initial;
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const supabase=url&&key?createClient(url,key):null;
export async function loadSite():Promise<Site>{if(!supabase)return initial;const {data,error}=await supabase.from('site_content').select('content').eq('id',1).maybeSingle();if(error)throw error;return data?{...initial,...data.content}:initial;}
