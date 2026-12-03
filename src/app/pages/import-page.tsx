import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  XCircle,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ButtonLink } from '@/components/ui/button-link'
import { buttonStyles } from '@/components/ui/button-styles'
import { Card, CardContent } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { Spinner } from '@/components/ui/spinner'
import { useImportTimeEntries } from '@/features/time-entries/hooks'
import { timeEntriesApi } from '@/lib/api/endpoints'
import { ApiError } from '@/lib/api/errors'
import type { ImportResult } from '@/lib/api/types'
import { saveBlob } from '@/lib/api/client'
import { formatNumber } from '@/lib/format'

const MAX_FILE_SIZE = 10 * 1024 * 1024 // matches the API's MAX_FILE_SIZE (10 MB)

type Step = 'format' | 'fichier' | 'resultat'

const STEPS: Array<{ key: Step; label: string }> = [
  { key: 'format', label: 'Format' },
  { key: 'fichier', label: 'Fichier' },
  { key: 'resultat', label: 'Résultat' },
]

function stepIndex(step: Step): number {
  return STEPS.findIndex((entry) => entry.key === step)
}

function StepIndicator({ current }: { current: Step }) {
  const currentIdx = stepIndex(current)
  return (
    <ol className="flex items-center gap-2 text-sm" aria-label="Étapes d’importation">
      {STEPS.map((entry, index) => {
        const state = index < currentIdx ? 'done' : index === currentIdx ? 'current' : 'todo'
        return (
          <li key={entry.key} className="flex items-center gap-2" aria-current={state === 'current' ? 'step' : undefined}>
            <span
              className={
                state === 'done'
                  ? 'flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white'
                  : state === 'current'
                    ? 'flex h-6 w-6 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary ring-2 ring-primary/30'
                    : 'flex h-6 w-6 items-center justify-center rounded-full bg-muted text-xs font-semibold text-ink-secondary'
              }
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <span
              className={
                state === 'todo' ? 'hidden text-ink-secondary sm:inline' : 'hidden font-medium text-ink sm:inline'
              }
            >
              {entry.label}
            </span>
            {index < STEPS.length - 1 ? (
              <span className="h-px w-6 bg-border" aria-hidden="true" />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

function ResultChip({
  tone,
  label,
  value,
}: {
  tone: 'primary' | 'success' | 'danger'
  label: string
  value: number
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-3">
      <Badge variant={tone}>{formatNumber(value)}</Badge>
      <span className="text-sm text-ink-secondary">{label}</span>
    </div>
  )
}

export function ImportPage() {
  const [step, setStep] = useState<Step>('format')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const importEntries = useImportTimeEntries()
  const uploading = importEntries.isPending
  const [result, setResult] = useState<ImportResult | null>(null)
  const [failure, setFailure] = useState<ApiError | null>(null)
  const [templatePending, setTemplatePending] = useState(false)
  const [templateError, setTemplateError] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const acceptFile = (candidate: File | null | undefined) => {
    setFileError(null)
    if (!candidate) return
    if (!/\.xlsx$/i.test(candidate.name)) {
      setFileError(
        'Format non pris en charge. Utilisez un fichier .xlsx (les anciens fichiers .xls ne sont pas lisibles).',
      )
      return
    }
    if (candidate.size > MAX_FILE_SIZE) {
      setFileError('Fichier trop volumineux. La taille maximale est de 10 Mo.')
      return
    }
    setFile(candidate)
  }

  const downloadTemplate = async () => {
    setTemplateError(false)
    setTemplatePending(true)
    try {
      const response = await timeEntriesApi.downloadTemplate()
      saveBlob(response, 'modele-pointages.xlsx')
    } catch {
      setTemplateError(true)
    } finally {
      setTemplatePending(false)
    }
  }

  const upload = async () => {
    if (!file) return
    setFileError(null)
    try {
      const imported = await importEntries.mutateAsync(file)
      setResult(imported)
      setFailure(null)
      setStep('resultat')
    } catch (cause) {
      setResult(null)
      setFailure(cause instanceof ApiError ? cause : null)
      setStep('resultat')
    }
  }

  const restart = () => {
    setFile(null)
    setFileError(null)
    setResult(null)
    setFailure(null)
    setStep('fichier')
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-20">
      <Link
        to="/pointages"
        className="inline-flex items-center gap-1.5 text-sm text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Retour aux pointages
      </Link>

      <PageHeader
        title="Importer des pointages"
        description="Chargez un fichier Excel rempli depuis la pointeuse ou à la main."
      />

      <StepIndicator current={step} />

      {step === 'format' ? (
        <Card>
          <CardContent className="space-y-5">
            <div className="flex items-start gap-3">
              <FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <div className="space-y-3">
                <h2 className="text-base font-semibold text-ink">Format attendu</h2>
                <p className="text-sm text-ink-secondary">
                  Le fichier doit contenir une feuille dont la première ligne porte les colonnes
                  suivantes (les noms doivent correspondre ; les colonnes en trop sont ignorées) :
                </p>
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-sm">
                    <caption className="sr-only">Colonnes attendues dans le fichier Excel</caption>
                    <thead>
                      <tr className="bg-muted text-left text-xs text-ink-secondary">
                        <th scope="col" className="px-3 py-2 font-medium">Employee ID</th>
                        <th scope="col" className="px-3 py-2 font-medium">Date</th>
                        <th scope="col" className="px-3 py-2 font-medium">Clock In</th>
                        <th scope="col" className="px-3 py-2 font-medium">Clock Out</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-t border-border">
                        <td className="px-3 py-2 tabular-nums">1</td>
                        <td className="px-3 py-2">2025-11-06</td>
                        <td className="px-3 py-2 tabular-nums">09:00:00</td>
                        <td className="px-3 py-2 tabular-nums">17:30:00</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <ul className="list-disc space-y-1 pl-5 text-sm text-ink-secondary">
                  <li>
                    <strong className="text-ink">Employee ID</strong> : l’identifiant de l’employé
                    (visible dans l’URL de sa fiche).
                  </li>
                  <li>
                    <strong className="text-ink">Date</strong> au format <code>AAAA-MM-JJ</code>,{' '}
                    <strong className="text-ink">Clock In</strong> requis,{' '}
                    <strong className="text-ink">Clock Out</strong> facultatif.
                  </li>
                  <li>Un seul pointage par employé et par jour ; 10 000 lignes maximum. Les fichiers .xls (ancien format binaire) doivent être enregistrés en .xlsx.</li>
                </ul>
              </div>
            </div>

            <Alert variant="warning" title="Le modèle contient une ligne d’exemple">
              Supprimez la ligne de démonstration avant d’importer, sinon l’import échouera
              (pointage déjà existant pour cet exemple).
            </Alert>

            {templateError ? (
              <Alert variant="danger" title="Téléchargement impossible">
                Le modèle n’a pas pu être récupéré. Vérifiez votre connexion puis réessayez.
              </Alert>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" onClick={() => void downloadTemplate()} disabled={templatePending}>
                {templatePending ? <Spinner /> : <Download className="h-4 w-4" aria-hidden="true" />}
                Télécharger le modèle
              </Button>
              <Button onClick={() => setStep('fichier')}>Continuer</Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 'fichier' ? (
        <Card>
          <CardContent className="space-y-5">
            <div
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault()
                setDragging(false)
                acceptFile(event.dataTransfer.files[0])
              }}
              className={
                dragging
                  ? 'rounded-card border-2 border-dashed border-primary bg-primary-soft/40 p-8 text-center'
                  : 'rounded-card border-2 border-dashed border-border-strong bg-canvas p-8 text-center'
              }
            >
              <Upload className="mx-auto h-6 w-6 text-ink-secondary" aria-hidden="true" />
              <p className="mt-2 text-sm text-ink">
                Glissez-déposez votre fichier .xlsx ici, ou
              </p>
              <label
                className={
                  buttonStyles({ variant: 'outline', size: 'sm' }) +
                  ' mt-3 cursor-pointer focus-within:ring-2 focus-within:ring-primary/40 focus-within:ring-offset-2'
                }
              >
                Parcourir…
                <input
                  ref={inputRef}
                  type="file"
                  accept=".xlsx"
                  className="sr-only"
                  onChange={(event) => acceptFile(event.target.files?.[0])}
                />
              </label>
              <p className="mt-3 text-xs text-ink-secondary">.xlsx uniquement · 10 Mo maximum</p>
            </div>

            {fileError ? (
              <p className="text-sm text-danger" role="alert">
                {fileError}
              </p>
            ) : null}

            {file ? (
              <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3">
                <FileSpreadsheet className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{file.name}</p>
                  <p className="text-xs text-ink-secondary">{(file.size / 1024).toFixed(0)} Ko</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setFile(null)
                    if (inputRef.current) inputRef.current.value = ''
                  }}
                >
                  Retirer
                </Button>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="ghost" onClick={() => setStep('format')}>
                Retour
              </Button>
              <Button onClick={() => void upload()} disabled={!file || uploading}>
                {uploading ? <Spinner className="text-white" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
                {uploading ? 'Import en cours…' : 'Importer le fichier'}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 'resultat' ? (
        <Card>
          <CardContent className="space-y-5">
            {result ? (
              <>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" aria-hidden="true" />
                  <div>
                    <h2 className="text-base font-semibold text-ink">Import réussi</h2>
                    <p className="mt-1 text-sm text-ink-secondary">
                      {formatNumber(result.imported)} pointage
                      {result.imported > 1 ? 's' : ''} créé
                      {result.imported > 1 ? 's' : ''} sur {formatNumber(result.total)} ligne
                      {result.total > 1 ? 's' : ''} du fichier.
                    </p>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <ResultChip tone="primary" label="Lignes du fichier" value={result.total} />
                  <ResultChip tone="success" label="Pointages importés" value={result.imported} />
                  <ResultChip tone="danger" label="Échecs" value={result.failed} />
                </div>
              </>
            ) : failure ? (
              <>
                <div className="flex items-start gap-3">
                  <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-danger" aria-hidden="true" />
                  <div>
                    <h2 className="text-base font-semibold text-ink">Import refusé</h2>
                    <p className="mt-1 text-sm text-ink-secondary">
                      Aucun pointage n’a été créé : le fichier doit être corrigé puis réimporté
                      intégralement.
                    </p>
                  </div>
                </div>

                <Alert variant="danger" title={failure.messageText}>
                  {failure.rowErrors.length > 0
                    ? 'Corrigez les lignes signalées ci-dessous puis réimportez le fichier.'
                    : 'Vérifiez le fichier puis réessayez.'}
                </Alert>

                {failure.importCounters ? (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <ResultChip
                      tone="primary"
                      label="Lignes du fichier"
                      value={failure.importCounters.total ?? 0}
                    />
                    <ResultChip
                      tone="success"
                      label="Pointages importés"
                      value={failure.importCounters.imported ?? 0}
                    />
                    <ResultChip
                      tone="danger"
                      label="Échecs"
                      value={failure.importCounters.failed ?? 0}
                    />
                  </div>
                ) : null}

                {failure.rowErrors.length > 0 ? (
                  <div className="overflow-hidden rounded-lg border border-border">
                    <p className="border-b border-border bg-muted px-3 py-2 text-xs font-medium text-ink-secondary">
                      {failure.rowErrors.length} problème
                      {failure.rowErrors.length > 1 ? 's' : ''} détecté
                      {failure.rowErrors.length > 1 ? 's' : ''}
                    </p>
                    <ul className="divide-y divide-border text-sm">
                      {failure.rowErrors.map((rowError, index) => (
                        <li key={index} className="flex items-start gap-2 px-3 py-2 text-ink">
                          <AlertTriangle
                            className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                            aria-hidden="true"
                          />
                          <span className="break-words">{rowError}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" onClick={restart}>
                Importer un autre fichier
              </Button>
              <ButtonLink to="/pointages">Voir les pointages</ButtonLink>
              {failure ? (
                <Button variant="ghost" onClick={() => void downloadTemplate()} disabled={templatePending}>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Télécharger le modèle
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
