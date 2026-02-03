
import { GoogleGenAI } from "@google/genai";

export const generateLessonPlan = async (topic: string, ageGroup: string, context?: string): Promise<string> => {
  if (!process.env.API_KEY) {
    return "Erro: Chave de API não configurada (API_KEY).";
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const prompt = `
      Crie um esboço de aula curto e prático.
      
      Público Alvo: ${ageGroup}
      Tema: ${topic}
      Contexto Adicional: ${context || 'Nenhum'}

      Estrutura desejada (use Markdown):
      1. Versículo Chave
      2. Objetivo da Aula
      3. Quebra-gelo / Introdução (3-5 min)
      4. Tópicos Principais (Resumidos)
      5. Aplicação Prática
      6. Ideia de Dinâmica ou Atividade Visual
      
      Mantenha a linguagem encorajadora e adequada à faixa etária.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: "Você é um assistente pedagógico experiente de Escola Bíblica Dominical (EBD). Sua missão é criar esboços de aula inspiradores, bíblicos e práticos para professores de diversas faixas etárias.",
      },
    });

    return response.text || "Não foi possível gerar o conteúdo.";
  } catch (error) {
    console.error("Erro ao chamar Gemini API:", error);
    return "Ocorreu um erro ao tentar gerar a aula.";
  }
};

export const generateVisualAid = async (topic: string, ageGroup: string): Promise<string | null> => {
  if (!process.env.API_KEY) return null;
  
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const prompt = `Uma ilustração bíblica, didática e inspiradora sobre o tema: "${topic}", adequada para o público "${ageGroup}". Estilo artístico limpo, cores vivas, ambiente acolhedor. Sem textos escritos na imagem.`;
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: "16:9"
        }
      }
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Erro ao gerar imagem:", error);
    return null;
  }
};
