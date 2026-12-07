import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, FileJson, FileText } from 'lucide-react';
import { Button } from './Button';
import styles from '../../styles/modules/ui/ExportMenu.module.scss';

export function ExportMenu({ onExportJson, onExportMarkdown, disabled = false, label = 'Export' }) {
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);

    useEffect(() => {
        if (!open) return;

        const handleClickOutside = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) {
                setOpen(false);
            }
        };

        const handleEscape = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    return (
        <div className={styles.exportWrap} ref={wrapRef}>
            <Button
                variant="outline"
                className={styles.trigger}
                disabled={disabled}
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-haspopup="menu"
            >
                <Download size={16} />
                <span>{label}</span>
                <ChevronDown size={14} />
            </Button>

            {open && (
                <div className={styles.menu} role="menu" aria-label="Export format">
                    <button
                        type="button"
                        role="menuitem"
                        className={styles.menuItem}
                        onClick={() => {
                            setOpen(false);
                            onExportMarkdown?.();
                        }}
                    >
                        <span className={styles.itemIcon}>
                            <FileText size={15} />
                        </span>
                        <span className={styles.itemText}>
                            <strong>Markdown (.md)</strong>
                            <span>Formatted report</span>
                        </span>
                    </button>

                    <button
                        type="button"
                        role="menuitem"
                        className={styles.menuItem}
                        onClick={() => {
                            setOpen(false);
                            onExportJson?.();
                        }}
                    >
                        <span className={styles.itemIcon}>
                            <FileJson size={15} />
                        </span>
                        <span className={styles.itemText}>
                            <strong>JSON (.json)</strong>
                            <span>Raw structured data</span>
                        </span>
                    </button>
                </div>
            )}
        </div>
    );
}
