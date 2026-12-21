import {NextRequest} from "next/server";
import {forward} from "@/lib/proxy-api";
export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 return forward(request,"/api/flow/"+encodeURIComponent(id),"POST",120000);
}
