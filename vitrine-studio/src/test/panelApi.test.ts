import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, SAFETY_SECONDS, makeProducts, enrichProducts, metrics, initialStore, maskPhone, type Store } from '@/services/panelApi';
describe('Regras do painel',()=>{
 it('cada extração carrega até 30 fotos',()=>{expect(PAGE_SIZE).toBe(30);expect(makeProducts(PAGE_SIZE,12)).toHaveLength(30);});
 it('intervalo de segurança é de 4 segundos',()=>{expect(SAFETY_SECONDS).toBe(4);});
 it('novos lotes preservam IDs dos itens anteriores',()=>{const old=makeProducts(12);const added=makeProducts(30,old.length);expect(new Set([...old,...added].map(p=>p.id)).size).toBe(42);expect(old[0]?.selected).toBe(true);});
 it('IA modifica apenas produtos selecionados',()=>{const products=makeProducts(12);const result=enrichProducts(products);expect(result[0]?.description).toContain('hipoalergênico');expect(result[8]).toEqual(products[8]);});
 it('status comerciais alimentam métricas independentes',()=>{const stores:Store[]=['Lead','Pitch Enviado','Em Negociação','Fechada'].map((status,i)=>({...initialStore,id:`test-${i}`,status:status as Store['status']}));expect(metrics(stores)).toEqual({total:4,awaiting:1,negotiating:2,closed:1});});
 it('WhatsApp mantém máscara com DDD brasileiro',()=>{expect(maskPhone('11999991234')).toBe('(11) 99999-1234');});
});
