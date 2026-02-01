
// Fix: Use correct Gemini model and response property access. Follow Coding Guidelines.
import { GoogleGenAI } from "@google/genai";

export const generateLessonPlan = async (topic: string, ageGroup: string, context?: string): Promise<string> => {
  if (!process.env.API_KEY) {
    return "Erro: Chave de API não configurada (API_KEY).";
  }

  // Create a new GoogleGenAI instance right before making an API call to ensure it always uses the most up-to-date API key.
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

    // Use gemini-3-flash-preview for text tasks.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: "Você é um assistente pedagógico experiente de Escola Bíblica Dominical (EBD). Sua missão é criar esboços de aula inspiradores, bíblicos e práticos para professores de diversas faixas etárias.",
      },
    });

    // Directly access the .text property of GenerateContentResponse.
    return response.text || "Não foi possível gerar o conteúdo.";
  } catch (error) {
    console.error("Erro ao chamar Gemini API:", error);
    return "Ocorreu um erro ao tentar gerar a aula. Verifique sua conexão ou tente novamente.";
  }
};
