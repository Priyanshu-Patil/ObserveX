import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import styles from '../../styles/modules/layout/PageTransition.module.scss';

export function PageTransition({ children, pageKey, className, mode = 'wait' }) {
    const location = useLocation();
    const shouldReduceMotion = useReducedMotion();
    const currentKey = pageKey || location.pathname;

    const variants = shouldReduceMotion
        ? {
              initial: { opacity: 0 },
              animate: { opacity: 1 },
              exit: { opacity: 0 },
          }
        : {
              initial: {
                  opacity: 0,
                  y: 6,
              },
              animate: {
                  opacity: 1,
                  y: 0,
                  transition: {
                      duration: 0.14,
                      ease: [0.22, 1, 0.36, 1],
                  },
              },
              exit: {
                  opacity: 0,
                  transition: {
                      duration: 0.07,
                      ease: 'easeOut',
                  },
              },
          };

    return (
        <AnimatePresence mode={mode}>
            <motion.div
                key={currentKey}
                variants={variants}
                initial="initial"
                animate="animate"
                exit="exit"
                className={`${styles.pageTransitionWrapper} ${className || ''}`}
            >
                {children}
            </motion.div>
        </AnimatePresence>
    );
}

export default PageTransition;
