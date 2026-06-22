import { Section, Page, PageDimensions, ComponentInstance } from '../types.js';

/**
 * Page Fitter — Sequential fill algorithm that distributes sections OR components
 * across pages while STRICTLY preserving document order.
 *
 * REGRA CRITICA: A ordem no documento original NUNCA pode ser alterada.
 *
 * Supports both legacy Section-based and new ComponentInstance-based fitting.
 */
export class PageFitter {
  protected usableHeight: number;

  constructor(dimensions: PageDimensions) {
    this.usableHeight = dimensions.height - dimensions.marginTop - dimensions.marginBottom;
  }

  // =========================================================================
  // Legacy: Section-based fitting
  // =========================================================================

  fit(sections: Section[]): Page[] {
    const pages: Page[] = [];

    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];

      if (section.keepWithNext && i + 1 < sections.length) {
        const nextSection = sections[i + 1];
        const combinedHeight = section.estimatedHeightMm + nextSection.estimatedHeightMm;

        const currentPage = pages.length > 0 ? pages[pages.length - 1] : null;
        const fitsInCurrent =
          currentPage &&
          currentPage.totalEstimatedHeightMm + combinedHeight <= this.usableHeight;

        if (!fitsInCurrent) {
          pages.push({
            pageNumber: pages.length + 1,
            sections: [],
            components: [],
            totalEstimatedHeightMm: 0,
          });
        }

        if (combinedHeight > this.usableHeight) {
          console.warn(
            ` ⚠ Par keepWithNext "${section.type}+${nextSection.type}" (${combinedHeight}mm) excede altura da pagina (${this.usableHeight}mm).`,
          );
        }

        this.placeSection(section, pages);
        this.placeSection(nextSection, pages);
        i++;
        continue;
      }

      this.placeSection(section, pages);
    }

    pages.forEach((p, i) => (p.pageNumber = i + 1));
    return pages;
  }

  private placeSection(section: Section, pages: Page[]): void {
    const currentPage = pages.length > 0 ? pages[pages.length - 1] : null;

    if (currentPage) {
      const usedHeight = currentPage.totalEstimatedHeightMm;
      const remaining = this.usableHeight - usedHeight;

      if (section.estimatedHeightMm <= remaining) {
        currentPage.sections.push(section);
        currentPage.totalEstimatedHeightMm += section.estimatedHeightMm;
        return;
      }
    }

    const newPage: Page = {
      pageNumber: pages.length + 1,
      sections: [section],
      components: [],
      totalEstimatedHeightMm: section.estimatedHeightMm,
    };

    if (section.estimatedHeightMm > this.usableHeight) {
      console.warn(
        ` ⚠ Secao "${section.type}" (${section.estimatedHeightMm}mm) excede altura da pagina (${this.usableHeight}mm).`,
      );
      newPage.totalEstimatedHeightMm = this.usableHeight;
    }

    pages.push(newPage);
  }

  // =========================================================================
  // New: Component-based fitting
  // =========================================================================

  // eslint-disable-next-line complexity
  fitComponents(
    components: ComponentInstance[],
    componentConstraints: Map<string, { fullPage: boolean; canSharePage: boolean }>,
  ): Page[] {
    const pages: Page[] = [];

    for (let i = 0; i < components.length; i++) {
      const comp = components[i];
      const constraints = componentConstraints.get(comp.type);
      const isFullPage = constraints?.fullPage ?? false;

      if (comp.keepWithNext && !isFullPage && i + 1 < components.length) {
        const nextComp = components[i + 1];
        const nextConstraints = componentConstraints.get(nextComp.type);
        const nextIsFullPage = nextConstraints?.fullPage ?? false;

        if (!nextIsFullPage) {
          const combinedHeight = comp.estimatedHeightMm + nextComp.estimatedHeightMm;
          const currentPage = pages.length > 0 ? pages[pages.length - 1] : null;
          const currentHasFullPage = currentPage
            ? currentPage.components.some((c) => componentConstraints.get(c.type)?.fullPage)
            : false;
          const fitsInCurrent =
            currentPage &&
            !currentHasFullPage &&
            currentPage.totalEstimatedHeightMm + combinedHeight <= this.usableHeight;

          if (!fitsInCurrent) {
            pages.push({
              pageNumber: pages.length + 1,
              sections: [],
              components: [],
              totalEstimatedHeightMm: 0,
            });
          }

          if (combinedHeight > this.usableHeight) {
            console.warn(
              ` ⚠ Par keepWithNext "${comp.type}+${nextComp.type}" (${combinedHeight}mm) excede altura da pagina (${this.usableHeight}mm).`,
            );
          }

          this.placeComponent(comp, pages, constraints, componentConstraints);
          this.placeComponent(nextComp, pages, nextConstraints, componentConstraints);
          i++;
          continue;
        }
      }

      this.placeComponent(comp, pages, constraints, componentConstraints);
    }

    pages.forEach((p, i) => (p.pageNumber = i + 1));
    return pages;
  }

  private placeComponent(
    comp: ComponentInstance,
    pages: Page[],
    constraints: { fullPage: boolean; canSharePage: boolean } | undefined,
    allConstraints: Map<string, { fullPage: boolean; canSharePage: boolean }>,
  ): void {
    const isFullPage = constraints?.fullPage ?? false;

    if (isFullPage) {
      const newPage: Page = {
        pageNumber: pages.length + 1,
        sections: [],
        components: [comp],
        totalEstimatedHeightMm: Math.min(comp.estimatedHeightMm, this.usableHeight),
      };

      if (comp.estimatedHeightMm > this.usableHeight) {
        console.warn(
          ` ⚠ Componente "${comp.type}" (${comp.estimatedHeightMm}mm) excede altura da pagina (${this.usableHeight}mm).`,
        );
      }

      pages.push(newPage);
      return;
    }

    const currentPage = pages.length > 0 ? pages[pages.length - 1] : null;

    if (currentPage) {
      const hasFullPage = currentPage.components.some(
        (c) => allConstraints?.get(c.type)?.fullPage,
      );

      if (!hasFullPage) {
        const usedHeight = currentPage.totalEstimatedHeightMm;
        const remaining = this.usableHeight - usedHeight;

        if (comp.estimatedHeightMm <= remaining) {
          currentPage.components.push(comp);
          currentPage.totalEstimatedHeightMm += comp.estimatedHeightMm;
          return;
        }
      }
    }

    const newPage: Page = {
      pageNumber: pages.length + 1,
      sections: [],
      components: [comp],
      totalEstimatedHeightMm: Math.min(comp.estimatedHeightMm, this.usableHeight),
    };

    if (comp.estimatedHeightMm > this.usableHeight) {
      console.warn(
        ` ⚠ Componente "${comp.type}" (${comp.estimatedHeightMm}mm) excede altura da pagina (${this.usableHeight}mm).`,
      );
    }

    pages.push(newPage);
  }

  // =========================================================================
  // Stats (works for both sections and components)
  // =========================================================================

  getStats(pages: Page[]): {
    pageCount: number;
    sectionCount: number;
    avgFillPercent: number;
    totalFillMm: number;
  } {
    const sectionCount = pages.reduce(
      (sum, p) => sum + (p.sections?.length ?? 0) + (p.components?.length ?? 0),
      0,
    );
    const totalFillMm = pages.reduce((sum, p) => sum + p.totalEstimatedHeightMm, 0);
    const maxFillMm = pages.length * this.usableHeight;
    const avgFillPercent = maxFillMm > 0 ? (totalFillMm / maxFillMm) * 100 : 0;

    return {
      pageCount: pages.length,
      sectionCount,
      avgFillPercent: Math.round(avgFillPercent * 10) / 10,
      totalFillMm,
    };
  }

  // =========================================================================
  // Dry-Run Height Validation (RF-16)
  // =========================================================================

  dryRun(components: ComponentInstance[]): {
    valid: boolean;
    overflowCount: number;
    warnings: string[];
  } {
    const warnings: string[] = [];
    let overflowCount = 0;

    for (const comp of components) {
      if (comp.estimatedHeightMm > this.usableHeight) {
        overflowCount++;
        warnings.push(
          `Componente "${comp.id}" (${comp.type}) ${comp.estimatedHeightMm}mm > ${this.usableHeight}mm`,
        );
      }
    }

    // Simula empilhamento sequencial
    let currentPageFill = 0;
    for (const comp of components) {
      if (comp.estimatedHeightMm > this.usableHeight) {
        currentPageFill = 0;
        continue;
      }
      if (currentPageFill + comp.estimatedHeightMm > this.usableHeight) {
        currentPageFill = comp.estimatedHeightMm;
      } else {
        currentPageFill += comp.estimatedHeightMm;
      }
    }

    return { valid: overflowCount === 0, overflowCount, warnings };
  }
}
