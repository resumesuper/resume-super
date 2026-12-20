export function guidance(el: HTMLElement) {
  const letter: Record<string, string> = {
    'letter.date': 'Use the date you plan to send this letter.',
    'letter.recipient': 'Include a name, team and company if you know them.',
    'letter.subject': 'Name the position and include a job reference if available.',
    'letter.greeting': 'Use a name or try “Dear Hiring Team,”.',
    'letter.body': 'Explain why you want this role. Share a relevant result and how it could help the team.',
    'letter.closing': 'Thank the reader and sign with your name.',
  }
  if (Object.hasOwn(letter, el.dataset.field!)) return letter[el.dataset.field!]
  const kind = el.closest<HTMLElement>('.part')?.dataset.kind
  if (el.matches('.fullName')) return 'Use the name you want employers to know you by. A photo is optional.'
  if (el.matches('.role')) return 'Use the title of the job you want, such as Receptionist.'
  if (el.matches('.email')) return 'Use an email you check often. A phone number works too.'
  if (el.matches('.phone'))
    return 'Include your country code if applying abroad. You can skip this if you added an email.'
  if (el.matches('.address')) return 'City and region are enough. Leave your street address out.'
  if (el.matches('.website'))
    return 'A portfolio or professional profile is optional. Leave this blank to skip it.'
  if (el.matches('.section-name'))
    return 'Rename this heading to describe the section. Empty sections stay out of your PDF.'
  if (el.matches('.title')) {
    if (kind === 'school') return 'Name your degree, diploma or course. You can include studies in progress.'
    if (kind === 'project') return 'Give your project a short name. A class project or club event counts.'
    if (kind === 'volunteer') return 'Describe your role, such as event volunteer or club treasurer.'
    if (kind === 'certificate') return 'Enter the name printed on your certificate.'
    return 'Use the job title you held, such as Sales Assistant.'
  }
  if (el.matches('.subtitle')) {
    if (kind === 'school') return 'Enter the school, college or training provider.'
    if (kind === 'project')
      return 'Name the school or group behind the project. Skip this for a personal project.'
    if (kind === 'certificate') return 'Name the organization that issued your certificate.'
    return 'Name the employer or organization. For independent work, you can use “Self-employed”.'
  }
  if (el.matches('.location')) return 'Add a city or “Remote”, or leave this field blank.'
  if (el.matches('.dates')) {
    if (kind === 'school') return 'A graduation year is enough. For ongoing studies, try “Expected 2027”.'
    if (kind === 'certificate') return 'Include the year you earned it and when it expires, if applicable.'
    return 'Use a year or a date range, such as Jun 2022 – Present.'
  }
  if (el.matches('.body')) {
    if (kind === 'summary') return 'Start with your area of work, one strength and the kind of role you want.'
    if (kind === 'skills') return 'List skills, tools or languages you use. Separate them with commas.'
    if (kind === 'language') return 'Add a language and your level, such as “French (conversational)”.'
    if (kind === 'project')
      return 'What did you organize, build or improve? Describe your part and who benefited.'
    if (kind === 'school') return 'Mention relevant classes, awards or activities.'
    if (kind === 'custom')
      return 'Describe what you want the reader to know. Start a new line for each point.'
    return 'Start with an action. What changed, and who benefited? Include a number only if you know it.'
  }
  return 'Leave this empty to keep it out of your PDF.'
}
