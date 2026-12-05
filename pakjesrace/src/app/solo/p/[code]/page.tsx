import SoloController from "./solo-controller";
export default async function Page({params}:{params:Promise<{code:string}>}) { const {code}=await params; return <SoloController code={code.toUpperCase()}/>; }
