import React, { useState } from 'react';

/**
 * Represents a row pasted into the first panel. This comes from the "comp sist" tab
 * where the user is expected to paste three columns: guia do prestador, beneficiário (nome),
 * and remessa. Only these fields are used for matching.
 */
interface Panel1Row {
  guia: string;
  nome: string;
  remessa: string;
}

/**
 * Represents a row pasted into the second panel. This comes from the "comp plan" tab
 * where the user is expected to paste four columns: guia operadora, remessa, nome, valor.
 */
interface Panel2Row {
  guia: string;
  remessa: string;
  nome: string;
  valor: number;
}

/**
 * Represents an aggregated match between panel 1 and panel 2. The same guia, remessa and nome
 * appear in both panels. The valor is the sum of all matching values from panel 2.
 */
interface ResultRow {
  guia: string;
  remessa: string;
  nome: string;
  valor: number;
}

/**
 * Utility to parse a value string (possibly containing currency symbols or thousands
 * separators) into a floating point number. Uses comma as decimal separator when found.
 */
function parseValor(raw: string): number {
  // Remove any non-digit, non-decimal separators characters. Keep comma and dot.
  const cleaned = raw.replace(/[^0-9,.-]/g, '');
  // Replace comma with dot for decimal conversion and remove thousands separators.
  // If there are multiple commas or dots, only the last one is considered decimal.
  const normalized = cleaned.replace(/\.(?=\d{3}(,|$))/g, '').replace(',', '.');
  const number = parseFloat(normalized);
  return isNaN(number) ? 0 : number;
}

/**
 * Parses text pasted into Panel 1. Splits on newlines and tabs. Filters out rows with
 * fewer than three columns.
 */
function parsePanel1(text: string): Panel1Row[] {
  const lines = text.trim().split(/\r?\n/);
  const rows: Panel1Row[] = [];
  for (const line of lines) {
    // Split by tab (\t) because copying from Google Sheets uses tabs.
    const cols = line.split(/\t+/);
    if (cols.length >= 3) {
      const [guia, nome, remessa] = cols;
      rows.push({
        guia: guia?.trim() ?? '',
        nome: nome?.trim() ?? '',
        remessa: remessa?.trim() ?? '',
      });
    }
  }
  return rows;
}

/**
 * Parses text pasted into Panel 2. Splits on newlines and tabs. Filters out rows with
 * fewer than four columns.
 */
function parsePanel2(text: string): Panel2Row[] {
  const lines = text.trim().split(/\r?\n/);
  const rows: Panel2Row[] = [];
  for (const line of lines) {
    const cols = line.split(/\t+/);
    if (cols.length >= 4) {
      const [guia, remessa, nome, valor] = cols;
      rows.push({
        guia: guia?.trim() ?? '',
        remessa: remessa?.trim() ?? '',
        nome: nome?.trim() ?? '',
        valor: parseValor(valor ?? ''),
      });
    }
  }
  return rows;
}

/**
 * Given two datasets (panel1Rows and panel2Rows), finds rows that match exactly on
 * guia, remessa and nome. Sums values from panel 2 when there are multiple matches.
 */
function computeMatches(panel1Rows: Panel1Row[], panel2Rows: Panel2Row[]): ResultRow[] {
  // Build a dictionary from panel2 rows keyed by guia|remessa|nome with sum of valor.
  const map = new Map<string, number>();
  for (const row of panel2Rows) {
    const key = `${row.guia}|${row.remessa}|${row.nome}`.toLowerCase();
    const existing = map.get(key) ?? 0;
    map.set(key, existing + row.valor);
  }
  // For each row in panel1, check if there is a matching key in map. If so, push result.
  const results: ResultRow[] = [];
  for (const row of panel1Rows) {
    const key = `${row.guia}|${row.remessa}|${row.nome}`.toLowerCase();
    const valor = map.get(key);
    if (valor !== undefined) {
      results.push({ guia: row.guia, remessa: row.remessa, nome: row.nome, valor });
    }
  }
  return results;
}

export default function App() {
  const [panel1Text, setPanel1Text] = useState('');
  const [panel2Text, setPanel2Text] = useState('');
  const [results, setResults] = useState<ResultRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  function handleCompute() {
    setError(null);
    try {
      const panel1Rows = parsePanel1(panel1Text);
      const panel2Rows = parsePanel2(panel2Text);
      if (panel1Rows.length === 0 || panel2Rows.length === 0) {
        setError('Por favor, insira dados válidos em ambos os painéis.');
        setResults([]);
        return;
      }
      const matches = computeMatches(panel1Rows, panel2Rows);
      setResults(matches);
    } catch (e) {
      setError('Ocorreu um erro ao processar os dados. Verifique o formato e tente novamente.');
      setResults([]);
    }
  }

  // Calculates the total value of all results for display.
  const total = results.reduce((sum, row) => sum + row.valor, 0);

  return (
    <div className="container">
      <h1>Sistema de Conferência de Pagamentos</h1>
      <p>
        Cole os dados nas áreas abaixo conforme as instruções. Use o separador padrão do Google
        Planilhas (tab) ao colar.
      </p>
      <div className="panels">
        <div className="panel">
          <h2>Painel 1 - comp sist</h2>
          <p>Insira: Guia do prestador, Beneficiário, Remessa</p>
          <textarea
            value={panel1Text}
            onChange={(e) => setPanel1Text(e.target.value)}
            placeholder="guia\tnome\tremessa\n..."
          />
        </div>
        <div className="panel">
          <h2>Painel 2 - comp plan</h2>
          <p>Insira: Guia operadora, Remessa, Nome, Valor</p>
          <textarea
            value={panel2Text}
            onChange={(e) => setPanel2Text(e.target.value)}
            placeholder="guia\tremessa\tnome\tvalor\n..."
          />
        </div>
      </div>
      <button className="compute-button" onClick={handleCompute}>Conferir</button>
      {error && <div className="error">{error}</div>}
      <div className="results">
        <h2>Resultados - Pagos</h2>
        {results.length === 0 ? (
          <p>Nenhum pagamento encontrado.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Guia</th>
                <th>Remessa</th>
                <th>Nome</th>
                <th>Valor (R$)</th>
              </tr>
            </thead>
            <tbody>
              {results.map((row, index) => (
                <tr key={index}>
                  <td>{row.guia}</td>
                  <td>{row.remessa}</td>
                  <td>{row.nome}</td>
                  <td>{row.valor.toFixed(2)}</td>
                </tr>
              ))}
              <tr className="total-row">
                <td colSpan={3}>Total</td>
                <td>{total.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}