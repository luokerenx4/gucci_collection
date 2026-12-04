import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfViewerProps {
  pdfUrl: string;
  arxivUrl: string;
  title: string;
  targetPage?: { page: number; nonce: number } | null;
  onPageChange?: (page: number) => void;
}

export function PdfViewer({
  pdfUrl,
  arxivUrl,
  title,
  targetPage,
  onPageChange,
}: PdfViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const [numPages, setNumPages] = useState<number>(0);
  const [pageNum, setPageNum] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [scale, setScale] = useState<number>(1.0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const computeFitScale = async (doc: pdfjsLib.PDFDocumentProxy) => {
    const stage = stageRef.current;
    if (!stage) return 1.0;
    try {
      const page = await doc.getPage(1);
      const baseViewport = page.getViewport({ scale: 1.0 });
      const availW = Math.max(260, stage.clientWidth - 36);
      const fitted = +(availW / baseViewport.width).toFixed(2);
      return Math.max(0.55, Math.min(1.45, fitted));
    } catch {
      return 1.0;
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPageNum(1);
    setPageInput('1');
    setNumPages(0);
    onPageChange?.(1);

    const loadingTask = pdfjsLib.getDocument({
      url: pdfUrl,
      cMapPacked: true,
    });

    loadingTask.promise
      .then(async (doc) => {
        if (cancelled) {
          doc.destroy();
          return;
        }
        if (pdfDocRef.current) {
          pdfDocRef.current.destroy();
        }
        pdfDocRef.current = doc;
        const fit = await computeFitScale(doc);
        if (cancelled) return;
        setScale(fit);
        setNumPages(doc.numPages);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'PDF 加载失败');
        setLoading(false);
      });

    return () => {
      cancelled = true;
      loadingTask.destroy();
      if (pdfDocRef.current) {
        pdfDocRef.current.destroy();
        pdfDocRef.current = null;
      }
    };
  }, [pdfUrl]);

  // Respond to external jump requests (e.g. clicking p.X in TranslationPane)
  useEffect(() => {
    if (!targetPage || numPages === 0) return;
    const clamped = Math.max(1, Math.min(numPages, targetPage.page));
    setPageNum(clamped);
    setPageInput(String(clamped));
    onPageChange?.(clamped);
    if (stageRef.current) {
      stageRef.current.scrollTop = 0;
    }
  }, [targetPage, numPages]);

  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || numPages === 0) return;

    let cancelled = false;
    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }

    doc.getPage(pageNum).then((page) => {
      if (cancelled) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale });
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const task = page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      });
      renderTaskRef.current = task;
      task.promise.catch(() => {
        // cancelled render
      });
    });

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [pageNum, scale, numPages]);

  const goPage = (target: number) => {
    if (numPages === 0) return;
    const clamped = Math.max(1, Math.min(numPages, target));
    setPageNum(clamped);
    setPageInput(String(clamped));
    onPageChange?.(clamped);
    if (stageRef.current) {
      stageRef.current.scrollTop = 0;
    }
  };

  return (
    <div className="pdf-pane" aria-label={`PDF 预览：${title}`}>
      <div className="pdf-toolbar">
        <div className="pdf-ctrl-group">
          <button
            type="button"
            className="pdf-btn"
            onClick={() => goPage(pageNum - 1)}
            disabled={pageNum <= 1 || loading}
            aria-label="上一页"
          >
            <ChevronLeft size={14} />
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseInt(pageInput, 10);
              if (!Number.isNaN(parsed)) goPage(parsed);
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <input
              className="pdf-page-input"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              aria-label="当前页码"
            />
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--mist-on-dark)' }}>
              / {numPages || '—'}
            </span>
          </form>
          <button
            type="button"
            className="pdf-btn"
            onClick={() => goPage(pageNum + 1)}
            disabled={pageNum >= numPages || loading}
            aria-label="下一页"
          >
            <ChevronRight size={14} />
          </button>
        </div>

        <div className="pdf-ctrl-group">
          <button
            type="button"
            className="pdf-btn"
            onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
            aria-label="缩小"
          >
            <ZoomOut size={13} />
          </button>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 11, minWidth: 42, textAlign: 'center' }}>
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            className="pdf-btn"
            onClick={() => setScale((s) => Math.min(2.4, +(s + 0.15).toFixed(2)))}
            aria-label="放大"
          >
            <ZoomIn size={13} />
          </button>
          <button
            type="button"
            className="pdf-btn"
            onClick={async () => {
              if (pdfDocRef.current) {
                setScale(await computeFitScale(pdfDocRef.current));
              }
            }}
            title="适应当前栏宽"
            aria-label="适应宽度"
          >
            <RotateCcw size={12} /> 适宽
          </button>
        </div>

        <div className="pdf-ctrl-group">
          <a
            href={pdfUrl}
            target="_blank"
            rel="noreferrer"
            className="pdf-btn"
          >
            新窗打开 PDF <ExternalLink size={11} />
          </a>
          <a
            href={arxivUrl}
            target="_blank"
            rel="noreferrer"
            className="pdf-btn"
          >
            arXiv <ExternalLink size={11} />
          </a>
        </div>
      </div>

      <div ref={stageRef} className="pdf-canvas-stage scroller-dark">
        {loading && <div className="pdf-status">正在加载本地 PDF 论文...</div>}
        {error && (
          <div className="pdf-status">
            <p>内置渲染遇到异常：{error}</p>
            <a href={pdfUrl} target="_blank" rel="noreferrer" className="pdf-btn">
              使用浏览器原生打开 PDF <ExternalLink size={12} />
            </a>
          </div>
        )}
        {!loading && !error && (
          <div className="pdf-canvas-wrap">
            <canvas ref={canvasRef} />
          </div>
        )}
      </div>
    </div>
  );
}
