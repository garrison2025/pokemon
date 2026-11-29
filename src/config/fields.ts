import {incenseItems} from '../lib/breeding-outcomes';
import {types,themes,natures} from '../lib/engine';
import {ruleSets,abilities} from '../lib/type-rules';
import {creatures,realCatalog} from '../data/catalog';
export type Field={name:string,label:string,kind?:'number'|'select'|'textarea'|'text'|'multi'|'check',options?:string[],value?:string,min?:number,max?:number};
const select=(name:string,label:string,options:string[],value?:string):Field=>({name,label,kind:'select',options,value});
const num=(name:string,label:string,value:string,min:number,max:number):Field=>({name,label,kind:'number',value,min,max});
const area=(name:string,label:string,value:string):Field=>({name,label,kind:'textarea',value});
const txt=(name:string,label:string,value=''):Field=>({name,label,value});
const multi=(name:string,label:string,options:string[],value?:string):Field=>({name,label,kind:'multi',options,value});
const seed=txt('seed','Seed (optional)');
const eggs=['Monster','Water 1','Bug','Flying','Field','Fairy','Grass','Human-Like','Water 3','Mineral','Amorphous','Water 2','Ditto','Dragon','Undiscovered'];
const sexes=['Female','Male','Genderless','Unknown'];
const filter=[select('generation','Species generation',['Any',...Array.from({length:realCatalog?9:4},(_,i)=>String(i+1))]),select('type','Type',['Any',...types]),...(realCatalog?[select('forms','Varieties',['Default','All','Regional','Mega','Battle-only','Other'])]:[])];
export const fields:Record<string,Field[]>={
G01:[num('count','Team size','3',1,6),...filter,txt('speciesSearch','Name contains'),select('secondType','Additional type',['Any',...types]),txt('abilitySearch','Ability contains'),select('stage','Stage',realCatalog?['Any','Basic','Middle','Final','Single stage']:['Any','Starter','Basic','Final']),select('rarity','Rarity',realCatalog?['Any','Standard','Legendary','Mythical']:['Any','Common','Rare','Legendary']),...(realCatalog?[select('sexFilter','Eligible sex',['Any','Female','Male','Genderless']),select('starterFilter','First partner pool',['Any','Regional starter trios']),select('assignedNature','Assign nature (simulation)',['Any',...natures.map(n=>n.name)])]:[]),seed,{name:'unique',label:'Avoid shared types',kind:'check'},{name:'shiny',label:'Force shiny flag (simulation)',kind:'check'}],
G02:[select('rankMode','Ranking mode',['Shortlist then rank','Rank all']),...filter,txt('speciesSearch','Name contains'),txt('abilitySearch','Ability contains'),num('top','Export top N','5',1,realCatalog?100:12)],
G03:[select('theme','Theme',Object.keys(themes)),num('count','Ideas','12',1,60),num('min','Min length','3',2,20),num('max','Max length','12',2,20),seed],
G04:[select('wheelSource','Candidate source',['Custom list','Catalog pool']),...filter,area('pool','One candidate per line',creatures.slice(0,6).map(c=>c.name).join('\n')),{name:'remove',label:'Remove after spin',kind:'check'},select('mode','Mode',['Wheel','Adventure']),seed],
G05:[select('mode','Mode',['10 questions','60 seconds','Unlimited']),...filter,select('difficulty','Difficulty',['Easy','Hard'])],
G06:[select('view','View',['Defense','Offense','Team coverage','Full chart']),select('rules','Battle rules',[...ruleSets],'Gen IX'),select('first','Primary type',types,'Water'),select('second','Secondary type',['None',...types]),select('tera','Defensive Tera type',['None',...types,'Stellar']),select('ability','Defensive ability',[...abilities]),{name:'ignoreAbility',label:'Bypass selected ability (except Prism Armor)',kind:'check'},area('team','Team members (one or two types per line)','Water, Flying\nSteel, Fairy')],
G07:[select('typeMode','Mode',['Picker','Wheel (one type)'],'Picker'),num('count','Types','2',1,2),multi('pool','Allowed types',types,'ALL'),seed],
G08:[select('breedingGen','Offspring generation',['2','3','4','5','6','7','8','9'],'8'),...(realCatalog?[select('parentA','Parent A species',['Manual',...creatures.filter(x=>x.isDefault).map(x=>x.name)]),select('parentB','Parent B species',['Manual',...creatures.filter(x=>x.isDefault).map(x=>x.name)])]:[]),multi('a','Parent A egg groups',eggs,'Field'),select('sexA','Parent A sex',sexes,'Female'),multi('b','Parent B egg groups',eggs,'Field'),select('sexB','Parent B sex',sexes,'Male'),...(realCatalog?[select('incenseA','Parent A held incense',incenseItems,'None'),select('incenseB','Parent B held incense',incenseItems,'None')]:[])],
G09:[txt('search','Search nature'),select('up','Increases',['Any','Neutral','Attack','Defense','Speed','Sp. Attack','Sp. Defense']),select('down','Decreases',['Any','Neutral','Attack','Defense','Speed','Sp. Attack','Sp. Defense'])],
G10:[...(realCatalog?[select('ivSpecies','Pokémon / variety',['Manual',...creatures.map(x=>x.name)]),select('ivStat','Base stat to use',['HP','Attack','Defense','Sp. Attack','Sp. Defense','Speed'],'Attack')]:[]),num('base','Base stat','100',1,255),select('ivRule','Stat formula / EV limit',['Gen VI–IX','Gen III–V']),select('ivEVMode','EV across observations',['Fixed EV','Separate EV per observation']),select('kind','Stat kind',['Other','HP','Fixed 1 HP']),select('nature','Nature multiplier',['Unknown','0.9','1','1.1']),area('observations','Level, observed stat, EV or ?','100, 236, 0')],
G11:[multi('creatures','Select 2–6 creatures',creatures.map(c=>c.name),creatures.slice(0,2).map(c=>c.name).join('|'))],
G12:[txt('before','Current base attack, defense, stamina','100,100,100'),txt('after','Evolved base attack, defense, stamina','150,150,150'),txt('ivs','Attack, defense, stamina IVs','10,10,10'),txt('cpm','CP multiplier (known level)','0.5'),num('current','Current CP (0 = not checked)','0',0,100000)],
G13:[select('mode','Mode',['Daily UTC','Unlimited'])]
};
