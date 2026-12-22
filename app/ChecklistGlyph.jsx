export default function ChecklistGlyph({state}){
 return <svg className="checklistGlyph" width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={state==='missed'?'M4.5 4.5l7 7m0-7-7 7':'M3.3 8l3 3 6.4-6.3'}/></svg>;
}
