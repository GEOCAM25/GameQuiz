// Events from a Pulso stage are owned by its embedded game dispatcher. The event
// path is stable even if a game synchronously replaces its DOM on button click.
export function pulseOwnsEvent(view,path){
 return view==='feel'&&Array.isArray(path)&&path.some(node=>node?.classList?.contains('p-stage'))
}
