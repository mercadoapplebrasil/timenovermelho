// Nomes dos clubes: transforma o nome usado pela FIFA/CBF (ex.: 'Fortaleza Ec Saf - CE')
// no nome curto do site (ex.: 'Fortaleza') e num id estável (ex.: 'fortaleza').

// Clubes conhecidos: nome curto do site, UF e os nomes-base que a FIFA costuma usar.
export const CANON = [
  ['athletico-pr', 'Athletico-PR', 'PR', ['athletico paranaense', 'athletico']],
  ['atletico-mg', 'Atlético-MG', 'MG', ['atletico mineiro', 'atletico', 'clube atletico mineiro']],
  ['bahia', 'Bahia', 'BA', ['bahia', 'esporte clube bahia']],
  ['botafogo', 'Botafogo', 'RJ', ['botafogo', 'botafogo de futebol e regatas']],
  ['chapecoense', 'Chapecoense', 'SC', ['chapecoense', 'associacao chapecoense de futebol']],
  ['corinthians', 'Corinthians', 'SP', ['corinthians', 'sport club corinthians paulista']],
  ['coritiba', 'Coritiba', 'PR', ['coritiba', 'coritiba foot ball club']],
  ['cruzeiro', 'Cruzeiro', 'MG', ['cruzeiro', 'cruzeiro esporte clube']],
  ['flamengo', 'Flamengo', 'RJ', ['flamengo', 'clube de regatas do flamengo']],
  ['fluminense', 'Fluminense', 'RJ', ['fluminense', 'fluminense football club']],
  ['gremio', 'Grêmio', 'RS', ['gremio', 'gremio foot ball porto alegrense']],
  ['internacional', 'Internacional', 'RS', ['internacional', 'sport club internacional']],
  ['mirassol', 'Mirassol', 'SP', ['mirassol']],
  ['palmeiras', 'Palmeiras', 'SP', ['palmeiras', 'sociedade esportiva palmeiras']],
  ['rb-bragantino', 'RB Bragantino', 'SP', ['red bull bragantino', 'bragantino']],
  ['remo', 'Remo', 'PA', ['remo', 'clube do remo']],
  ['santos', 'Santos', 'SP', ['santos', 'santos futebol']],
  ['sao-paulo', 'São Paulo', 'SP', ['sao paulo', 'sao paulo futebol']],
  ['vasco', 'Vasco', 'RJ', ['vasco da gama', 'vasco', 'club de regatas vasco da gama']],
  ['vitoria', 'Vitória', 'BA', ['vitoria', 'esporte clube vitoria']],
  ['america-mg', 'América-MG', 'MG', ['america', 'america futebol']],
  ['athletic-club', 'Athletic Club', 'MG', ['athletic', 'athletic club']],
  ['atletico-go', 'Atlético-GO', 'GO', ['atletico', 'atletico goianiense']],
  ['avai', 'Avaí', 'SC', ['avai', 'avai futebol']],
  ['botafogo-sp', 'Botafogo-SP', 'SP', ['botafogo', 'botafogo futebol']],
  ['ceara', 'Ceará', 'CE', ['ceara', 'ceara sporting']],
  ['crb', 'CRB', 'AL', ['crb', 'clube de regatas brasil']],
  ['criciuma', 'Criciúma', 'SC', ['criciuma', 'criciuma esporte']],
  ['cuiaba', 'Cuiabá', 'MT', ['cuiaba', 'cuiaba esporte']],
  ['fortaleza', 'Fortaleza', 'CE', ['fortaleza', 'fortaleza esporte']],
  ['goias', 'Goiás', 'GO', ['goias', 'goias esporte']],
  ['juventude', 'Juventude', 'RS', ['juventude', 'esporte clube juventude']],
  ['londrina', 'Londrina', 'PR', ['londrina', 'londrina esporte']],
  ['nautico', 'Náutico', 'PE', ['nautico', 'clube nautico capibaribe']],
  ['novorizontino', 'Novorizontino', 'SP', ['gremio novorizontino', 'novorizontino']],
  ['operario-pr', 'Operário-PR', 'PR', ['operario', 'operario ferroviario']],
  ['ponte-preta', 'Ponte Preta', 'SP', ['ponte preta', 'associacao atletica ponte preta']],
  ['sao-bernardo', 'São Bernardo', 'SP', ['sao bernardo']],
  ['sport', 'Sport', 'PE', ['sport', 'sport recife', 'sport club do recife']],
  ['vila-nova', 'Vila Nova', 'GO', ['vila nova', 'vila nova futebol']],
  ['maringa', 'Maringá', 'PR', ['maringa', 'maringa futebol']],
  ['ferroviaria', 'Ferroviária', 'SP', ['ferroviaria', 'associacao ferroviaria de esportes']],
  ['santa-cruz', 'Santa Cruz', 'PE', ['santa cruz', 'santa cruz futebol']],
  ['inter-de-limeira', 'Inter de Limeira', 'SP', ['inter de limeira', 'internacional', 'associacao atletica internacional']],
  ['amazonas', 'Amazonas', 'AM', ['amazonas']],
  ['retro', 'Retrô', 'PE', ['retro', 'retro futebol brasil']],
  ['figueirense', 'Figueirense', 'SC', ['figueirense']],
  ['miramar-pb', 'Miramar-PB', 'PB', ['miramar']],
  ['colorado-pr', 'Colorado-PR', 'PR', ['colorado atletico', 'colorado']],
  ['flamengo-se', 'Flamengo-SE', 'SE', ['flamengo']],
  ['paysandu', 'Paysandu', 'PA', ['paysandu']],
  ['ituano', 'Ituano', 'SP', ['ituano']],
  ['guarani', 'Guarani', 'SP', ['guarani']],
  ['portuguesa', 'Portuguesa', 'SP', ['portuguesa']]
].map(([id, nome, uf, bases]) => ({ id, nome, uf, bases }));

export const NOTAS = {
  'flamengo-se': 'Sociedade Esportiva Flamengo, de Sergipe. Não é o Flamengo do Rio.'
};

export const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
export const slug = (s) => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function limpar(nome) {
  return semAcento(nome).toLowerCase()
    .replace(/\./g, '')
    .replace(/[-–,()]/g, ' ')
    .replace(/\b(sociedade anonima de futebol|antigo .*|s a f|saf|sa|fc|ec|ltda)\b/g, ' ')
    .replace(/\b(futebol clube|esporte clube|clube)\b/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

export function identificar(clubIn) {
  const bruto = String(clubIn || '').trim();
  const m = bruto.match(/^(.*?)\s*-\s*([A-Za-z]{2})$/);
  const nomeParte = m ? m[1] : bruto;
  const uf = m ? m[2].toUpperCase() : '';
  const base = limpar(nomeParte);
  const achado = CANON.find((c) => c.uf === uf && c.bases.includes(base));
  if (achado) return { id: achado.id, nome: achado.nome, uf };
  const legivel = nomeParte.replace(/\s*-?\s*\b(S\.?\s?a\.?\s?f\.?|Saf|Fc|Ec)\b\.?/gi, '').replace(/\s{2,}/g, ' ').trim();
  const nome = uf ? `${legivel}-${uf}` : legivel;
  return { id: slug(nome) || 'clube', nome, uf };
}
