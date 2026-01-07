import React, { useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf';
import pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export default function FileUploader({ onFileProcessed }) {
  const [fileName, setFileName] = useState('');

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    setFileName(file.name);

    let questions;
    if (file.type === 'application/pdf') {
      questions = await extractQuestionsFromPDF(file);
    } else if (file.type === 'text/plain') {
      const text = await file.text();
      questions = generateQuestionsFromText(text);
    } else {
      alert("يرجى رفع ملف PDF أو ملف نصي بصيغة .txt");
      return;
    }
    onFileProcessed(questions);
  };

  const extractQuestionsFromPDF = async (file) => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let textContent = '';
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const strings = content.items.map(item => item.str);
      textContent += strings.join(' ') + '\n';
    }
    return generateQuestionsFromText(textContent);
  };

  const detectLanguage = (text) => {
    const arabicPattern = /[\u0600-\u06FF]/;
    return arabicPattern.test(text) ? 'arabic' : 'english';
  };

  const extractKeyword = (sentence) => {
    const words = sentence.split(' ').filter(word => word.length > 3);
    if (words.length === 0) return sentence.split(' ')[0];
    return words[Math.floor(Math.random() * words.length)];
  };

  const generateDynamicAnswers = (sentence, correctAnswer) => {
    let words = sentence
      .split(' ')
      .map(word => word.replace(/[.,?!:;"'-]/g, '').trim())
      .filter(word => word.length > 3);

    const uniqueWords = Array.from(new Set(words));

    let distractorCandidates = uniqueWords.filter(word => word.toLowerCase() !== correctAnswer.toLowerCase());
    
    distractorCandidates.sort(() => Math.random() - 0.5);

    let distractors = [];
    for (let candidate of distractorCandidates) {
      if (!distractors.includes(candidate)) {
        distractors.push(candidate);
      }
      if (distractors.length >= 3) break;
    }
    
    while (distractors.length < 3) {
      let variation = correctAnswer.split('');
      if (variation.length > 1) {
        const idx = Math.floor(Math.random() * (variation.length - 1));
        [variation[idx], variation[idx + 1]] = [variation[idx + 1], variation[idx]];
        variation = variation.join('');
        if (!distractors.includes(variation) && variation.toLowerCase() !== correctAnswer.toLowerCase()) {
          distractors.push(variation);
        }
      } else {
        let letter = String.fromCharCode(97 + Math.floor(Math.random() * 26));
        let variation2 = correctAnswer + letter;
        if (!distractors.includes(variation2)) {
          distractors.push(variation2);
        }
      }
    }
    return distractors;
  };

  
  const autoGenerateQuestion = (sentence, language) => {
    const keyword = extractKeyword(sentence);
    const arabicTemplates = [
      `ما المقصود بـ "${keyword}" في هذه الجملة؟`,
      `كيف تفسر استخدام "${keyword}" في: "${sentence}"؟`,
      `ما الدور الذي تلعبه "${keyword}" في سياق الجملة؟`,
      `كيف تؤثر "${keyword}" على المعنى العام للجملة؟`
    ];
    const englishTemplates = [
      `What does "${keyword}" mean in this context?`,
      `How would you interpret the use of "${keyword}" in: "${sentence}"?`,
      `What role does "${keyword}" play in the sentence?`,
      `How does "${keyword}" contribute to the overall meaning of the sentence?`
    ];
    return language === 'arabic'
      ? arabicTemplates[Math.floor(Math.random() * arabicTemplates.length)]
      : englishTemplates[Math.floor(Math.random() * englishTemplates.length)];
  };

  const generateQuestionsFromText = (text) => {
    const language = detectLanguage(text);
    const sentences = text
      .split(/[.؟!\n]/)
      .map(s => s.trim())
      .filter(Boolean);
    return sentences.slice(0, 10).map((sentence, index) => {
      const questionText = autoGenerateQuestion(sentence, language);
      const correctAnswer = extractKeyword(sentence);
      const fakeOptions = generateDynamicAnswers(sentence, correctAnswer);
      let options = [...fakeOptions, correctAnswer];
      options = options.sort(() => Math.random() - 0.5);
      return {
        id: `q-${index}-${Date.now()}`,
        question: questionText,
        answer: correctAnswer,
        options
      };
    });
  };

  return (
    <div className="file-upload">
      <label htmlFor="pdf-upload" style={{ display: "block", color: "white", marginBottom: 8 }}>
        📄 اختر ملف PDF أو TXT
      </label>
      <input
        type="file"
        id="pdf-upload"
        accept=".pdf,.txt"
        onChange={handleFileUpload}
        style={{ display: 'block', margin: '0 auto', color: 'white' }}
      />
      {fileName && <p>✅ تم رفع الملف: {fileName}</p>}
    </div>
  );
}

const Flashcard = ({ questions }) => {
  if (!questions || questions.length === 0) {
    return <p>لا توجد أسئلة لعرضها</p>;
  }
  return (
    <div>
      {questions.map((question) => (
        <div key={question.id} style={{ marginBottom: '20px', padding: '10px', border: '1px solid #ccc' }}>
          <p style={{ fontWeight: 'bold' }}>{question.question}</p>
          <ul>
            {question.options.map((option, index) => (
              <li key={index}>{option}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};
