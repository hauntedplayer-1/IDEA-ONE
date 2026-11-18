import { useEffect, useState } from 'react';
import { artifactApi } from '../lib/api';
import { createArtifactWriter } from '../lib/artifactWriter.mjs';

export default function useArtifactWriter() {
  const [write]=useState(()=>{
    let controller;
    const writer=createArtifactWriter((id,patch)=>artifactApi.update(id,patch,{signal:controller?.signal}));
    writer.open=()=>{controller=new AbortController();};
    writer.close=()=>{writer.cancel();controller?.abort();};
    return writer;
  });
  useEffect(()=>{
    write.open();
    return write.close;
  },[write]);
  return write;
}
