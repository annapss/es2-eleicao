package br.unirio.eleicao.config;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.boot.sql.init.dependency.DependsOnDatabaseInitialization;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;

@Component
@DependsOnDatabaseInitialization
public class MigracaoVotos implements InitializingBean {
    private final DataSource dataSource;

    public MigracaoVotos(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void afterPropertiesSet() throws SQLException {
        try (Connection conexao = dataSource.getConnection()) {
            conexao.setAutoCommit(false);
            try (Statement sql = conexao.createStatement()) {
                if (esquemaAntigo(sql)) {
                    reconstruir(conexao, sql);
                }
                conexao.commit();
            } catch (SQLException | RuntimeException e) {
                conexao.rollback();
                throw e;
            }
        }
    }

    private boolean esquemaAntigo(Statement sql) throws SQLException {
        try (var colunas = sql.executeQuery("PRAGMA table_info(voto)")) {
            while (colunas.next()) {
                if ("tipo".equals(colunas.getString("name"))) return false;
            }
            return true;
        }
    }

    private void reconstruir(Connection conexao, Statement sql) throws SQLException {
        sql.execute("DROP VIEW IF EXISTS vw_apuracao");
        sql.execute("DROP INDEX IF EXISTS ix_voto_apuracao");
        sql.execute("ALTER TABLE voto RENAME TO voto_anterior");
        sql.execute("ALTER TABLE voto_pendente RENAME TO voto_pendente_anterior");
        ScriptUtils.executeSqlScript(conexao, new ClassPathResource("db/schema-votos.sql"));
        sql.execute("""
                INSERT INTO voto (id, eleicao_id, cargo_id, candidato_id)
                SELECT id, eleicao_id, cargo_id, candidato_id FROM voto_anterior
                """);
        sql.execute("""
                INSERT INTO voto_pendente (eleitor_id, eleicao_id, cargo_id, candidato_id, registrado_em)
                SELECT eleitor_id, eleicao_id, cargo_id, candidato_id, registrado_em FROM voto_pendente_anterior
                """);
        sql.execute("DROP TABLE voto_anterior");
        sql.execute("DROP TABLE voto_pendente_anterior");
    }
}
