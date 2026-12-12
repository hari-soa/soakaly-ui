import { useEffect, useId, useRef, useState } from 'react';
import type { DragEvent, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { describeError } from '../../api/api_error';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { defaultAiApi } from '../../features/ai/ai_api';
import type { AiApi } from '../../features/ai/ai_api';
import type { AiLanguage } from '../../features/ai/ai_language';
import { IMPORT_FILE_ACCEPT, needsResize, validateImportFile } from '../../features/ai/file_rules';
import { LanguageDialog } from '../../features/ai/language_dialog';
import { OnlineOnly } from '../../features/offline/online_only';
import { useOnlineStatus } from '../../features/offline/online_status';
import { resizeImage } from '../../features/recipes/image_tools';
import {
  CARD,
  DROP_HINT,
  DROP_TITLE,
  DROP_ZONE,
  DROP_ZONE_ACTIVE,
  ERROR,
  FILE_CHIP,
  FILE_INPUT,
  FOOTNOTE,
  HAND,
  HEADER,
  LINK,
  PAGE,
  PROGRESS,
  TAB,
  TAB_ACTIVE,
  TABS,
  TEXT,
  TEXTAREA,
  TITLE,
} from './recipe_import_page_styles';

type Source = 'link' | 'file' | 'text';

const SOURCES: Array<{ id: Source; label: string }> = [
  { id: 'link', label: 'Link' },
  { id: 'file', label: 'File' },
  { id: 'text', label: 'Text' },
];

const MIN_TEXT_LENGTH = 20;

export interface RecipeImportPageProps {
  api?: AiApi;
}

export const RecipeImportPage = ({ api = defaultAiApi }: RecipeImportPageProps) => {
  const online = useOnlineStatus();
  const navigate = useNavigate();
  const fileInputId = useId();
  const [source, setSource] = useState<Source>('link');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [working, setWorking] = useState(false);
  const [choosingLanguage, setChoosingLanguage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const chooseFile = (candidate: File | undefined) => {
    if (!candidate) {
      return;
    }
    const problem = validateImportFile(candidate);
    setError(problem);
    setFile(problem ? null : candidate);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  };

  const canSubmit = source === 'link' ? url.trim().length > 0 : source === 'text' ? text.trim().length >= MIN_TEXT_LENGTH : file !== null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit || working) {
      return;
    }
    setChoosingLanguage(true);
  };

  const startDraft = async (language: AiLanguage) => {
    setChoosingLanguage(false);
    if (!canSubmit || working) {
      return;
    }
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setWorking(true);
    setError(null);

    try {
      let draft;
      if (source === 'link') {
        draft = await api.draftFromUrl(url.trim(), language, current.signal);
      } else if (source === 'text') {
        draft = await api.draftFromText(text.trim(), language, current.signal);
      } else if (file) {
        const upload = needsResize(file) ? await resizeImage(file, 1600) : file;
        draft = await api.draftFromFile(upload, file.name, language, current.signal);
      } else {
        return;
      }
      navigate('/recipes/new', { state: { draft } });
    } catch (caught) {
      if (!(caught instanceof DOMException && caught.name === 'AbortError')) {
        setError(describeError(caught));
        setWorking(false);
      }
    }
  };

  if (!online) {
    return (
      <div className={PAGE}>
        <div className={HEADER}>
          <p className={HAND}>let the AI take notes</p>
          <h1 className={TITLE}>Write a recipe from a source</h1>
        </div>
        <OnlineOnly what="AI import">{null}</OnlineOnly>
      </div>
    );
  }

  return (
    <div className={PAGE}>
      <div className={HEADER}>
        <p className={HAND}>let the AI take notes</p>
        <h1 className={TITLE}>Write a recipe from a source</h1>
        <p className={TEXT}>Paste a link, drop a photo or a video, or paste some text. You will review the recipe before it is saved.</p>
      </div>

      <form className={CARD} onSubmit={handleSubmit} noValidate>
        <div className={TABS} role="tablist" aria-label="Source of the recipe">
          {SOURCES.map(({ id, label }) => (
            <button key={id} type="button" role="tab" aria-selected={source === id} className={`${TAB} ${source === id ? TAB_ACTIVE : ''}`} onClick={() => setSource(id)} disabled={working}>
              {label}
            </button>
          ))}
        </div>

        {source === 'link' ? (
          <Field
            label="Link to a web page or a YouTube video"
            type="url"
            inputMode="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            hint="Cooking sites and YouTube videos with a description or captions work best."
            disabled={working}
          />
        ) : null}

        {source === 'text' ? (
          <div className="space-y-1.5">
            <label htmlFor={`${fileInputId}_text`} className="block text-sm font-semibold">
              Recipe text
            </label>
            <textarea id={`${fileInputId}_text`} className={TEXTAREA} value={text} onChange={(event) => setText(event.target.value)} placeholder="Paste the recipe, a message from a friend, a note..." maxLength={50000} disabled={working} />
          </div>
        ) : null}

        {source === 'file' ? (
          <div className="space-y-3">
            <label
              htmlFor={fileInputId}
              className={`${DROP_ZONE} ${dragging ? DROP_ZONE_ACTIVE : ''}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              <span className={DROP_TITLE}>Choose a file or drop it here</span>
              <span className={DROP_HINT}>Photo of a dish or of a page, video, or text file. Up to 30 MB.</span>
            </label>
            <input id={fileInputId} type="file" className={FILE_INPUT} accept={IMPORT_FILE_ACCEPT} onChange={(event) => chooseFile(event.target.files?.[0])} disabled={working} />
            {file ? (
              <div className={FILE_CHIP}>
                <span>{file.name}</span>
                <button type="button" className="text-ink-soft hover:text-danger" onClick={() => setFile(null)} disabled={working}>
                  Remove
                </button>
              </div>
            ) : null}
            <p className={FOOTNOTE}>A video is read through pictures taken along its length; its sound is not analyzed.</p>
          </div>
        ) : null}

        {error ? (
          <p className={ERROR} role="alert">
            {error}
          </p>
        ) : null}

        {working ? (
          <p className={PROGRESS} role="status">
            Reading the source and writing the recipe. This can take up to a minute...
          </p>
        ) : null}

        <Button type="submit" loading={working} disabled={!canSubmit}>
          Write the recipe
        </Button>
      </form>

      {choosingLanguage ? <LanguageDialog onChoose={startDraft} onCancel={() => setChoosingLanguage(false)} /> : null}

      <p className={FOOTNOTE}>
        Prefer to write it yourself?{' '}
        <Link to="/recipes/new" className={LINK}>
          Start from a blank page
        </Link>
      </p>
    </div>
  );
};
