import './Equipment.css';

interface EquipmentItem {
    name: string;
    desc: string;
}

interface EquipmentCategory {
    title: string;
    className: string;
    items: EquipmentItem[];
}

const EQUIPMENT_CATEGORIES: EquipmentCategory[] = [
    {
        title: 'TELESKOP',
        className: 'equipment-category',
        items: [
            { name: 'Sky-Watcher BKP 150/750', desc: '150mm f/5 Newton' },
            { name: 'Sky-Watcher Evoguide 50', desc: 'Szukacz/guider' },
            { name: 'HEQ5 Pro', desc: 'GoTo, autoguiding' },
        ],
    },
    {
        title: 'KAMERA',
        className: 'equipment-category border-left',
        items: [
            { name: 'ZWO ASI 533 MC Pro Color', desc: 'chłodzona' },
            { name: 'ZWO ASI120MM Mini', desc: 'autoguider' },
        ],
    },
    {
        title: 'AKCESORIA',
        className: 'equipment-category border-top',
        items: [
            { name: 'Baader MPCC III', desc: 'korektor komy' },
            { name: 'ASI AIR plus', desc: 'komputer, automatyzacja' },
        ],
    },
    {
        title: 'SOFTWARE',
        className: 'equipment-category border-top border-left',
        items: [
            { name: 'Deep Sky Stacker', desc: 'stackowanie' },
            { name: 'Photoshop', desc: 'obróbka' },
        ],
    },
];

export default function Equipment() {
    return (
        <section className="equipment-section">
            <div className="equipment-container module-card">
                <div className="module-header" style={{ marginBottom: '20px' }}>
                    <h2>🔭 Sprzęt</h2>
                    <span className="module-subtitle">Zestaw astrofotograficzny</span>
                </div>
                <div className="equipment-grid">
                    {EQUIPMENT_CATEGORIES.map(category => (
                        <div key={category.title} className={category.className}>
                            <h3 className="category-title">{category.title}</h3>
                            <div className="equipment-list">
                                {category.items.map(item => (
                                    <div key={item.name} className="equipment-item">
                                        <span className="item-name">{item.name}</span>
                                        <span className="item-desc">{item.desc}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
