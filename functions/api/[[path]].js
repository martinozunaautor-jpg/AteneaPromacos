import {handle} from '../resolver.mjs'
import catalog from '../../dist/libros.json'
export function onRequest({request}){return handle(request,catalog)}
