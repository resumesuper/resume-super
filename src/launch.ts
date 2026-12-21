import { createResume, type Resume } from './model'
import { templates, templateId } from './catalog'
import { listDrafts, makeDraft, readLibrary, type Draft, ConflictError } from './storage'
import { t } from './locale'
import { $ } from './ui'

type Hooks = {
  open: (doc: Draft, focus?: boolean) => void
  saveNew: (doc: Draft, focus?: boolean) => Promise<void>
  task: (work: () => Promise<void>) => void
  setup: (template: string) => void
  toast: (message: string) => void
  refresh: () => Promise<void>
}

export async function launch(action: string, hooks: Hooks, template?: string, role?: string) {
  const dialog = $<HTMLDialogElement>('dialog')
  const { task, open } = hooks
  const blank = () => {
    const data = createResume(false)
    data.name = t('My Resume')
    data.design.template = templateId(template ?? '')
    data.design.color = templates.find((x) => x.id === data.design.template)?.accent ?? data.design.color
    for (const s of data.sections) s.label = t(s.label)
    return data
  }
  type Finish = (data: Resume) => Promise<void>
  const save: Finish = async (data) => {
    const names = new Set((await listDrafts().catch(() => [])).map((x) => x.data.name))
    const title = data.name
    for (let n = 2; names.has(data.name); n++) data.name = title.slice(0, 74) + ' ' + n
    await hooks.saveNew(makeDraft(data), !data.profile.fullName.trim())
  }
  const run = (work: () => Promise<void>) => {
    dialog.close()
    task(work)
  }

  async function guide(data: Resume, finish: Finish, back: () => void, prompt?: string) {
    const { interview } = await import('./interview')
    interview(
      dialog,
      data,
      (approved) => run(() => finish(approved)),
      () => {
        dialog.close()
        back()
      },
      prompt,
    )
  }
  async function studio(data: Resume, finish: Finish, restore?: () => void) {
    const { showStudio } = await import('./studio')
    showStudio(dialog, data, {
      role,
      restore,
      finish: (approved) => run(() => finish(approved)),
      guide: restore
        ? undefined
        : (selected, back, prompt) => run(() => guide(selected, finish, back, prompt)),
    })
  }
  async function profile() {
    const [{ careerProfile }, { chooseProfile, addFromProfile }, { snapshot, drafts }] = await Promise.all([
      import('./career-profile'),
      import('./profile-store'),
      readLibrary(),
    ])
    const expected = snapshot.profile
    const create = async (data: Resume, source?: Draft) => {
      let saved
      try {
        saved = await addFromProfile(expected, data, source)
      } catch (error) {
        if (source) throw error
        // Keep approved answers editable even when local storage fills or
        // another tab pins a different master during the interview.
        await save(data)
        hooks.toast(t('This resume is not linked to My profile.'))
        return
      }
      open(saved, !source && !data.profile.fullName.trim())
    }
    careerProfile(dialog, drafts, expected, {
      choose: (id) =>
        task(async () => {
          const selected = drafts.find((d) => d.id === id)
          if (id && !selected) throw new ConflictError()
          await chooseProfile(expected, selected)
          await hooks.refresh()
          await profile()
        }),
      create: (guided) =>
        task(async () => {
          const data = blank()
          data.name = t('My profile')
          if (guided) await guide(data, create, () => task(profile))
          else await create(data)
        }),
      edit: (id) =>
        task(async () => {
          const current = await readLibrary()
          const master = current.drafts.find((d) => d.id === id && !d.trashed)
          if (!master || current.snapshot.profile !== id) throw new ConflictError()
          open(master)
        }),
      apply: (source, data) => task(() => create(data, source)),
      studio: (source, data, restore) =>
        task(() => studio(data, (styled) => create(styled, source), restore ?? (() => task(profile)))),
    })
  }
  if (action === 'profile') return profile()
  if (action === 'guide') return guide(blank(), save, () => hooks.setup(template ?? 'classic'))
  return studio(blank(), save)
}
