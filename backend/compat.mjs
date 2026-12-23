// Consumer checks for the flat Booking schemas, not a generic OpenAPI diff.
export function compare(base, candidate) {
  const operation = doc => doc.paths?.['/events/{eventId}/bookings']?.post
  const baseline = operation(base), next = operation(candidate)
  const shape = prop => prop ? [prop.type, prop.format, prop.const].filter(v=>v!=null).join(' · ') : '∅'
  const schema = (doc,status) => {
    const value = operation(doc)?.responses?.[status]?.content?.['application/json']?.schema
    return value?.$ref ? doc.components?.schemas?.[value.$ref.split('/').pop()] : value
  }
  const checks = []
  function check(name, expected, actual){
    checks.push({name, expected, actual, pass: expected===actual})
  }
  const params = next?.parameters || []
  const key = p => p.in+' · '+p.name
  for(const p of baseline.parameters){
    check(key(p), shape(p.schema), shape(params.find(v=>key(v)===key(p))?.schema))
  }
  for(const p of params){
    if(p.required && !baseline.parameters.some(v=>key(v)===key(p) && v.required))
      check(key(p), '∅', 'required')
  }
  for(const status of Object.keys(baseline.responses)){
    const before = schema(base,status), after = schema(candidate,status)
    check(status, shape(before), shape(after))
    for(const field of before.required){
      check(status+' · '+field, shape(before.properties[field]),
        after?.required?.includes(field) ? shape(after.properties?.[field]) : '∅')
    }
  }
  return checks
}

export function variant(doc, index){
  const copy = structuredClone(doc)
  const booking = copy.components.schemas.Booking
  if(index===1) booking.properties.note={type:'string'}
  if(index===2) booking.required=booking.required.filter(k=>k!=='bookingId')
  if(index===3) booking.properties.eventId={type:'string'}
  if(index===4) delete copy.paths['/events/{eventId}/bookings'].post.responses['409']
  return copy
}
