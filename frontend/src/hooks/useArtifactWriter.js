import { useState } from 'react';
import { artifactApi } from '../lib/api';
import { createArtifactWriter } from '../lib/artifactWriter.mjs';

export default function useArtifactWriter() {
  const [write]=useState(()=>createArtifactWriter(artifactApi.update));
  return write;
}
