'use client';
import {useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {useDeskLocale} from './locale';
export default function CanvasExitDialog({onSave,onDiscard,onCancel}){
 const {t}=useDeskLocale(),ref=useRef(null);
 useEffect(()=>{const el=ref.current;if(el&&!el.open)el.showModal()},[]);
 return createPortal(<dialog className="entryDialog canvasExitDialog" ref={ref} aria-labelledby="canvas-exit-heading" onCancel={e=>{e.preventDefault();onCancel()}}>
 <div className="canvasExitContent"><header><span className="canvasExitIcon" aria-hidden="true">⌑</span><div><h2 id="canvas-exit-heading">{t('تغییرات بوم ذخیره شود؟','Save canvas changes?')}</h2><p>{t('قبل از خروج انتخاب کن با تغییرات چه کار کنیم.','Choose what to do with your changes before leaving.')}</p></div><button type="button" aria-label={t('بستن','Close')} onClick={onCancel}>×</button></header>
 <div className="canvasExitActions"><button type="button" className="primary" autoFocus onClick={onSave}>{t('ذخیره و خروج','Save and exit')}</button><button type="button" className="canvasDiscard" onClick={onDiscard}>{t('خروج بدون ذخیره','Discard and exit')}</button><button type="button" onClick={onCancel}>{t('لغو','Cancel')}</button></div></div></dialog>,document.body)
}
