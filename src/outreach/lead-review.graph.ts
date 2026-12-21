import { END, StateGraph } from '@langchain/langgraph';

type State = { researchNote: string; qualificationNote: string };
export async function runLeadReview(input: {
  research: () => Promise<string>;
  qualify: () => Promise<string>;
}) {
  const graph = new StateGraph<State>({
    channels: { researchNote: null, qualificationNote: null },
  })
    .addNode('research', async () => {
      try { return { researchNote: await input.research() }; }
      catch { return { researchNote: 'New research unavailable. Qualification used the sources already saved.' }; }
    })
    .addNode('qualification', async () => ({ qualificationNote: await input.qualify() }))
    .setEntryPoint('research')
    .addEdge('research', 'qualification')
    .addEdge('qualification', END)
    .compile();
  return graph.invoke({ researchNote: '', qualificationNote: '' });
}
